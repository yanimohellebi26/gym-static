"""Repères image et monde (3D) avec les modèles lite et full. Mêmes fenêtres que extract_landmarks.py, plus des repos neufs."""
import csv, json, sys, importlib.util
from multiprocessing import Pool
from pathlib import Path
spec = importlib.util.spec_from_file_location("ex", Path(__file__).with_name("extract_landmarks.py")); ex = importlib.util.module_from_spec(spec); spec.loader.exec_module(ex)
MODELS = ("lite", "full")
H = Path.home() / "serie-pose"

def run(job):
    video, windows, outs = job
    try:
        import cv2, mediapipe as mp
        from mediapipe.tasks.python import BaseOptions, vision
        cv2.setNumThreads(1)
        def make(m): return vision.PoseLandmarker.create_from_options(vision.PoseLandmarkerOptions(
            base_options=BaseOptions(model_asset_path=str(H / f"pose_landmarker_{m}.task"), delegate=BaseOptions.Delegate.CPU),
            running_mode=vision.RunningMode.VIDEO, num_poses=1, min_pose_detection_confidence=.6, min_pose_presence_confidence=.6, min_tracking_confidence=.6))
        cap = cv2.VideoCapture(str(video)); rate = cap.get(cv2.CAP_PROP_FPS) or 30; i = 0; total = 0
        for (start, end), (out, meta) in zip(windows or [(0, float("inf"))], outs):
            det = {m: make(m) for m in MODELS}; frames = {m: [] for m in MODELS}; n = 0; size = {}
            while i / rate < end and cap.grab():
                now, i = i / rate, i + 1
                if now < start or now - start < n / ex.FPS - 1e-6: continue
                ok, image = cap.retrieve()
                if not ok: continue
                size = {"width": image.shape[1], "height": image.shape[0]}; t = round(n * 1000 / ex.FPS)
                img = mp.Image(image_format=mp.ImageFormat.SRGB, data=cv2.cvtColor(image, cv2.COLOR_BGR2RGB))
                for m in MODELS:
                    r = det[m].detect_for_video(img, t)
                    frames[m].append({"t": t, "landmarks": [{"x": round(p.x, 4), "y": round(p.y, 4), "visibility": round(p.visibility or 0, 3)} for p in r.pose_landmarks[0]] if r.pose_landmarks else None,
                                      "world": [[round(p.x, 3), round(p.y, 3), round(p.z, 3)] for p in r.pose_world_landmarks[0]] if r.pose_world_landmarks else None})
                n += 1
            for m in MODELS:
                det[m].close()
                if n: (H / f"v2_{m}" / out).write_text(json.dumps({**meta, **size, "frames": frames[m]}, separators=(",", ":")))
            total += n
        return f"{Path(video).name} : {total} images"
    except Exception as e:
        return f"{Path(video).name} : ÉCHEC {e!r}"

def repcount():
    root = next(p.parent for p in (H / "repcount").rglob("annotation") if p.is_dir())
    for v, _, _, outs in ex.repcount_jobs(root, None, Path("rc")): yield v, None, [(("rc-" + outs[0][0].name), outs[0][1])]

def mmfit(n0, n1):
    for video in sorted((H / "mmfit").glob("w*_rgb.mp4"))[n0:n1]:
        for v, _, windows, outs in ex.mmfit_jobs(H / "mmfit_raw/mm-fit", type("D", (), {"glob": lambda s, p, v=video: [v]})(), None, Path("mm")):
            items = [(w, ("mm-" + o.name, m)) for w, (o, m) in zip(windows, outs)]
            # Repos neufs : le reste de chaque pause, par tranches de 30 s, hors marges de 10 s et hors extrait déjà utilisé.
            w = video.name[1:3]; sets = sorted((int(a) / 30, int(b) / 30) for a, b, *_ in csv.reader(open(H / f"mmfit_raw/mm-fit/w{w}/w{w}_labels.csv")))
            used = [x for x, (o, m) in items if m.get("rest")]; prev = 0; split = "test" if w in ex.MMFIT_TEST else "train"
            for k, (a, b) in enumerate(sets):
                s = prev + 10; j = 0
                while s + 30 <= a - 10:
                    if not any(s < y and s + 30 > x for x, y in used):
                        items.append(((s, s + 30), (f"mm-{split}-w{w}-{k:02d}-neuf{j}.json", {"dataset": "MM-Fit", "name": f"w{w}-{k:02d}", "split": split, "rest": True, "neuf": True}))); j += 1; s += 30
                    else: s += 5
                prev = b
            items.sort(key=lambda x: x[0][0])
            # Une fenêtre ne doit pas chevaucher la suivante : lecture en une passe.
            yield v, [x[0] for x in items], [x[1] for x in items]

def ucf():
    for cls, ident in (("BenchPress", "developpe-couche-barre"), ("BodyWeightSquats", "bodyweight-squat")):
        lines = (H / f"ucf/ann/annotations/repetition_label/{cls}.txt").read_text().split("\n")
        for name, marks in zip(lines[::2], lines[1::2]):
            if name.strip(): yield H / f"ucf/UCF-101/{cls}/{name.strip()}.avi", None, [(f"ucf-{name.strip()}.json", {"dataset": "UCFRep", "name": name.strip(), "split": "neuf", "exerciseId": ident, "marks": marks.split()})]

if __name__ == "__main__":
    what, workers = sys.argv[1], int(sys.argv[2])
    for m in MODELS: (H / f"v2_{m}").mkdir(exist_ok=True)
    jobs = list({"repcount": repcount, "ucf": ucf}[what]() if what != "mmfit" else mmfit(int(sys.argv[3]), int(sys.argv[4])))
    print(len(jobs), "vidéos", flush=True)
    with Pool(workers) as pool:
        for n, line in enumerate(pool.imap_unordered(run, jobs), 1): print(f"[{n}/{len(jobs)}] {line}", flush=True)
