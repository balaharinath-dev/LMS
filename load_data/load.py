"""
LMS Data Loader
===============
Loads course structure and video data into MongoDB in exact tree order.

INPUT FILES NEEDED:
-------------------
1. tree.json - Hierarchical course structure (in correct learning order)
2. summaries.json - Array of video summaries (can be in random order)

COLLECTIONS CREATED:
--------------------
1. courses - Course structure with hierarchy
2. videos - Individual video documents with summaries
"""

from pymongo import MongoClient
from datetime import datetime
import json

# ============================================================================
# MONGODB CONNECTION
# ============================================================================
MONGO_URI = (
    "mongodb+srv://db_user:test%40123@cluster0.zzoldhw.mongodb.net/"
    "?retryWrites=true&w=majority&appName=Cluster0"
)

client = MongoClient(MONGO_URI)
db = client["LMS"]

# Collections
courses_col = db["courses"]
videos_col = db["videos"]


# ============================================================================
# UTILITY FUNCTIONS
# ============================================================================
def load_json_file(filename):
    """Load JSON data from file"""
    print(f"   📄 Loading {filename}...")
    with open(filename, 'r', encoding='utf-8') as f:
        return json.load(f)


# ============================================================================
# CORE PROCESSING LOGIC
# ============================================================================
def process_node(node, summaries_dict, order_counter, path=[]):
    """
    Recursively process tree nodes in depth-first order.
    
    Args:
        node: Current node in tree
        summaries_dict: Dictionary mapping video_id -> summary data
        order_counter: List with single int for global video ordering
        path: Current path in tree hierarchy
    
    Returns:
        Processed node structure for course document
    """
    current_id = node.get("id")
    current_path = path + [current_id]
    node_type = node.get("type")
    
    # ========================================
    # VIDEO NODE - Create video document
    # ========================================
    if node_type == "video":
        video_id = node.get("video_id")
        
        # Match with summary data by video_id
        summary_data = summaries_dict.get(video_id, {})
        
        # Create video document
        video_doc = {
            "videoId": video_id,
            "youtubeUrl": node.get("video_url"),
            "title": node.get("video_title", node.get("title")),
            "summary": summary_data.get("summary", ""),
            "order": order_counter[0],  # Global order number
            "contentPath": current_path,  # Breadcrumb path
            "prompts": [],  # User prompts stored here
            "metadata": {
                "duration": None,
                "thumbnail": None,
                "tags": []
            },
            "createdAt": datetime.utcnow(),
            "updatedAt": datetime.utcnow()
        }
        
        # Insert into videos collection
        result = videos_col.insert_one(video_doc)
        order_counter[0] += 1  # Increment for next video
        
        # Return reference for course structure
        return {
            "id": current_id,
            "title": node.get("title"),
            "type": "video",
            "videoId": video_id,
            "videoDocId": str(result.inserted_id),
            "order": video_doc["order"]
        }
    
    # ========================================
    # FOLDER/TOPIC NODE - Process children
    # ========================================
    processed_items = []
    if "items" in node:
        for idx, item in enumerate(node["items"], 1):
            processed_item = process_node(item, summaries_dict, order_counter, current_path)
            processed_item["localOrder"] = idx  # Order within parent
            processed_items.append(processed_item)
    
    return {
        "id": current_id,
        "title": node.get("title"),
        "type": node_type,
        "items": processed_items
    }


# ============================================================================
# MAIN EXECUTION
# ============================================================================
def main():
    """
    Main loader function:
    1. Clear existing data
    2. Load input files
    3. Process tree in order
    4. Create course structure
    """
    
    print("\n" + "="*60)
    print("🚀 LMS DATA LOADER")
    print("="*60)
    
    # ========================================
    # Step 1: Clear existing data
    # ========================================
    print("\n📌 Step 1: Clearing existing collections...")
    courses_col.delete_many({})
    videos_col.delete_many({})
    print("   ✅ Collections cleared")
    
    # ========================================
    # Step 2: Load input files
    # ========================================
    print("\n📌 Step 2: Loading input files...")
    tree_data = load_json_file("tree.json")
    summaries_data = load_json_file("summaries.json")
    
    # Convert summaries to dict for O(1) lookup
    summaries_dict = {item["video_id"]: item for item in summaries_data}
    print(f"   ✅ Loaded {len(summaries_dict)} summaries")
    
    # ========================================
    # Step 3: Process tree in order
    # ========================================
    print("\n📌 Step 3: Processing course tree...")
    order_counter = [1]  # Mutable counter for global video order
    
    processed_structure = []
    for idx, item in enumerate(tree_data.get("items", []), 1):
        processed_item = process_node(
            item, 
            summaries_dict, 
            order_counter, 
            [tree_data.get("id")]
        )
        processed_item["localOrder"] = idx
        processed_structure.append(processed_item)
    
    print(f"   ✅ Processed {order_counter[0] - 1} videos in tree order")
    
    # ========================================
    # Step 4: Create course document
    # ========================================
    print("\n📌 Step 4: Creating course document...")
    course_doc = {
        "id": tree_data.get("id"),
        "title": tree_data.get("title"),
        "description": "Full Stack Development & AI Engineering Course",
        "type": "workflow",
        "structure": processed_structure,
        "metadata": {
            "totalVideos": videos_col.count_documents({}),
            "totalTopics": 0,  # Can calculate if needed
            "estimatedHours": None
        },
        "createdAt": datetime.utcnow(),
        "updatedAt": datetime.utcnow()
    }
    
    course_id = courses_col.insert_one(course_doc).inserted_id
    print(f"   ✅ Course created with ID: {course_id}")
    
    # ========================================
    # Summary
    # ========================================
    print("\n" + "="*60)
    print("✅ DATA LOAD COMPLETED SUCCESSFULLY")
    print("="*60)
    print(f"\n📊 Database Statistics:")
    print(f"   • Courses: {courses_col.count_documents({})}")
    print(f"   • Videos: {videos_col.count_documents({})} (in tree order)")
    print("\n" + "="*60 + "\n")


if __name__ == "__main__":
    main()