from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pymongo import MongoClient

# -------------------- App Init --------------------
app = FastAPI()

# -------------------- CORS --------------------
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],          # Restrict in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# -------------------- MongoDB --------------------
MONGO_URI = (
    "mongodb+srv://db_user:test%40123@cluster0.zzoldhw.mongodb.net/"
    "?retryWrites=true&w=majority&appName=Cluster0"
)

client = MongoClient(MONGO_URI)
db = client["LMS"]

courses_col = db["courses"]
videos_col = db["videos"]

# -------------------- Helpers --------------------
def collect_video_ids(items, video_ids: list):
    """Recursively collect all videoIds from course structure"""
    for item in items:
        if item.get("type") == "video" and item.get("videoId"):
            video_ids.append(item["videoId"])
        if "items" in item:
            collect_video_ids(item["items"], video_ids)


def enrich_items_with_videos(items, video_map: dict):
    """Recursively attach full video details to video nodes"""
    enriched = []

    for item in items:
        item_copy = dict(item)

        if item_copy.get("type") == "video":
            vid = item_copy.get("videoId")
            item_copy["video"] = video_map.get(vid)

        if "items" in item_copy:
            item_copy["items"] = enrich_items_with_videos(
                item_copy["items"], video_map
            )

        enriched.append(item_copy)

    return enriched

# -------------------- Routes --------------------
@app.get("/course/{course_id}")
def get_course(course_id: str):
    """
    Returns full course tree with embedded video metadata
    """
    course = courses_col.find_one({"id": course_id}, {"_id": 0})

    if not course:
        raise HTTPException(status_code=404, detail="Course not found")

    # 1️⃣ Collect all videoIds
    video_ids = []
    collect_video_ids(course["structure"], video_ids)

    # 2️⃣ Fetch all related videos
    videos = list(
        videos_col.find(
            {"videoId": {"$in": video_ids}},
            {"_id": 0}
        )
    )

    # 3️⃣ Create lookup map
    video_map = {video["videoId"]: video for video in videos}

    # 4️⃣ Enrich course structure
    course["structure"] = enrich_items_with_videos(
        course["structure"], video_map
    )

    return course