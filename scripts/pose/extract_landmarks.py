"""Extrait les repères MediaPipe de RepCount (partie A) et de MM-Fit, sans GPU ni navigateur.

  pip install mediapipe==0.10.15 opencv-python-headless "numpy<2"
  python extract_landmarks.py repcount <LLSP> <modele.task> <sortie> [processus]
  python extract_landmarks.py mmfit <étiquettes mm-fit> <vidéos wXX_rgb.mp4> <modele.task> <sortie> [processus]
  python extract_landmarks.py fichiers <modele.task> <sortie> <video>...

Même modèle et mêmes seuils que dist/pose-coach.js, à 10 images par seconde. L’application utilise MediaPipe 0.10.14,
absent de PyPI : 0.10.15 est la version la plus proche (écart mesuré dans docs/REP-COUNTING.md).
Seuls les repères sont écrits, dans un dossier ignoré par git : les vidéos ne sont ni versionnées ni redistribuées.
Une vidéo déjà traitée est sautée.
"""
import csv, json, os, sys
from multiprocessing import Pool
from pathlib import Path

# Sans cela, MediaPipe ouvre un contexte graphique sur la carte même quand le calcul est sur processeur.
os.environ["__EGL_VENDOR_LIBRARY_FILENAMES"] = os.environ["CUDA_VISIBLE_DEVICES"] = "/dev/null"
FPS = 10
MARGIN = 5      # secondes gardées avant et après chaque série de MM-Fit
REST = 30       # durée des extraits de repos de MM-Fit, en secondes
# Exercices communs avec l'application ; RepCount contient plusieurs orthographes.
REPCOUNT = {"squat": "bodyweight-squat", "squant": "bodyweight-squat", "push_up": "pompes", "pushups": "pompes",
            "pull_up": "tractions", "pullups": "tractions", "bench_pressing": "developpe-couche-barre",
            "benchpressing": "developpe-couche-barre", "bench_press": "developpe-couche-barre",
            "front_raise": "elevations-frontales", "frontraise": "elevations-frontales"}
MMFIT = {"squats": "bodyweight-squat", "pushups": "pompes", "dumbbell_shoulder_press": "developpe-epaules-halteres",
         "lunges": "fentes-halteres", "dumbbell_rows": "rowing-haltere", "bicep_curls": "curl-alterne",
         "tricep_extensions": "standing-dumbbell-triceps-extension", "lateral_shoulder_raises": "elevations-laterales"}
# Répartition par personne des auteurs de MM-Fit (train_multimodal_ar.py) ; les séances de validation servent au réglage.
MMFIT_TEST = {"00", "05", "12", "13", "20", "09", "10", "11"}


def landmarks(video, model, windows=None):
    """Lit la vidéo une fois ; un détecteur neuf par fenêtre [début, fin[ en secondes (toute la vidéo par défaut)."""
    import cv2, mediapipe as mp
    from mediapipe.tasks.python import BaseOptions, vision
    cv2.setNumThreads(1)
    options = vision.PoseLandmarkerOptions(
        base_options=BaseOptions(model_asset_path=str(model), delegate=BaseOptions.Delegate.CPU),
        running_mode=vision.RunningMode.VIDEO, num_poses=1, min_pose_detection_confidence=.6,
        min_pose_presence_confidence=.6, min_tracking_confidence=.6)
    cap = cv2.VideoCapture(str(video))
    rate = cap.get(cv2.CAP_PROP_FPS) or 30
    size = {"width": int(cap.get(cv2.CAP_PROP_FRAME_WIDTH)), "height": int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))}
    results, i = [], 0
    for start, end in windows or [(0, float("inf"))]:
        frames = []
        with vision.PoseLandmarker.create_from_options(options) as detector:
            while i / rate < end and cap.grab():
                now, i = i / rate, i + 1
                if now < start or now - start < len(frames) / FPS - 1e-6:
                    continue
                ok, image = cap.retrieve()
                if not ok:
                    continue
                size = {"width": image.shape[1], "height": image.shape[0]}
                found = detector.detect_for_video(mp.Image(image_format=mp.ImageFormat.SRGB, data=cv2.cvtColor(image, cv2.COLOR_BGR2RGB)),
                                                  round(len(frames) * 1000 / FPS)).pose_landmarks
                frames.append({"t": round(len(frames) * 1000 / FPS), "landmarks": [
                    {"x": round(p.x, 4), "y": round(p.y, 4), "visibility": round(p.visibility or 0, 3)} for p in found[0]] if found else None})
        results.append(frames)
    return size, results


def run(job):
    video, model, windows, outs = job
    try:
        size, results = landmarks(video, model, windows)
        for (out, meta), frames in zip(outs, results):
            if frames:
                out.write_text(json.dumps({**meta, **size, "frames": frames}, separators=(",", ":")))
        return f"{Path(video).name} : {sum(map(len, results))} images"
    except Exception as error:
        return f"{Path(video).name} : ÉCHEC {error}"


def repcount_jobs(root, model, out):
    videos = {p.name: p for p in (root / "video").rglob("*") if p.is_file()}
    missing = 0
    for split in ("train", "valid", "test"):
        with open(root / "annotation" / f"{split}.csv", encoding="utf-8-sig") as table:
            for row in csv.DictReader(table):
                if row["type"] not in REPCOUNT or not row["count"]:
                    continue
                target = out / f"{split}-{Path(row['name']).stem}.json"
                if row["name"] not in videos:
                    missing += 1
                elif not target.exists():
                    yield videos[row["name"]], model, None, [(target, {"dataset": "RepCount", "name": row["name"], "split": split,
                                                                      "exerciseId": REPCOUNT[row["type"]], "count": round(float(row["count"]))})]
    print(missing, "vidéos annotées introuvables", flush=True)


def mmfit_jobs(labels, videos, model, out):
    for video in sorted(videos.glob("w*_rgb.mp4")):
        w = video.name[1:3]
        table = labels / f"w{w}" / f"w{w}_labels.csv"
        split = "test" if w in MMFIT_TEST else "train"
        # Les étiquettes sont en numéros d'image à 30 images par seconde.
        sets = sorted((int(a) / 30, int(b) / 30, int(n), name) for a, b, n, name in csv.reader(open(table)))
        windows, outs, previous = [], [], 0
        for k, (start, end, count, name) in enumerate(sets):
            # Repos : au milieu du creux entre deux séries, hors marges.
            if start - previous > REST + 4 * MARGIN:
                middle = (start + previous) / 2
                windows.append((middle - REST / 2, middle + REST / 2))
                outs.append((out / f"{split}-w{w}-{k:02d}-repos.json", {"dataset": "MM-Fit", "name": f"w{w}-{k:02d}", "split": split, "rest": True}))
            if name in MMFIT:
                limit = min(start, (start + previous) / 2) if start - previous < 2 * MARGIN else start - MARGIN
                following = sets[k + 1][0] if k + 1 < len(sets) else end + 2 * MARGIN
                windows.append((max(0, limit), min(end + MARGIN, (end + following) / 2)))
                outs.append((out / f"{split}-w{w}-{k:02d}.json", {"dataset": "MM-Fit", "name": f"w{w}-{k:02d}", "split": split, "exerciseId": MMFIT[name],
                                                                 "count": count, "setStart": round((start - max(0, limit)) * 1000), "setEnd": round((end - max(0, limit)) * 1000)}))
            previous = end
        if not all(o.exists() for o, _ in outs):
            yield video, model, windows, outs


if __name__ == "__main__":
    command, *args = sys.argv[1:]
    if command == "fichiers":
        model, out, *files = map(Path, args)
        jobs, workers = [(f, model, None, [(out / f"{f.stem}.json", {"name": f.name})]) for f in files], 2
    else:
        count = {"repcount": 3, "mmfit": 4}[command]
        paths, workers = [Path(a) for a in args[:count]], int(args[count]) if len(args) > count else 4
        out = paths[-1]
        out.mkdir(parents=True, exist_ok=True)
        jobs = list((repcount_jobs if command == "repcount" else mmfit_jobs)(*paths))
    out.mkdir(parents=True, exist_ok=True)
    print(len(jobs), "vidéos à traiter", flush=True)
    with Pool(workers) as pool:
        for n, line in enumerate(pool.imap_unordered(run, jobs), 1):
            print(f"[{n}/{len(jobs)}] {line}", flush=True)
