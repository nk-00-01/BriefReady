import os
import re
from typing import List, Optional, Literal
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from google import genai
from google.genai import types

load_dotenv()

app = FastAPI(title="BriefReady API")

# Allow React frontend to call this backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Static vague-word dictionary (Hybrid Pre-Check)
VAGUE_TERMS = [
    "modern", "simple", "clean", "asap", "quickly", "fast",
    "soon", "nice", "good", "cheap", "budget-friendly",
    "cool", "user-friendly", "minimal", "basic", "urgent", "professional"
]

def find_vague_words(text: str) -> List[str]:
    found = []
    lower_text = text.lower()
    for term in VAGUE_TERMS:
        if re.search(rf"\b{re.escape(term)}\b", lower_text):
            found.append(term)
    return found

# Strict JSON Schema for Gemini Output
class RequirementItem(BaseModel):
    category: str = Field(description="e.g., Project Type, Core Feature, Timeline, Pages Count, Content Owner, Budget")
    status: Literal["Confirmed", "Unclear", "Missing"]
    detail: str = Field(description="Clear explanation without inventing assumptions")
    quote: Optional[str] = Field(default=None, description="Exact phrase from the original text for Confirmed/Unclear items; null for Missing")

class ChecklistItem(BaseModel):
    task: str = Field(description="Actionable deliverable or 'To be confirmed' field")
    status: Literal["Confirmed", "To be confirmed"]

class BriefAnalysis(BaseModel):
    project_type: str = Field(description="Detected type: Website, Mobile App, Game, Software, etc.")
    original_request: str
    flagged_vague_words: List[str]
    requirements: List[RequirementItem]
    checklist: List[ChecklistItem]
    client_questions: List[str] = Field(description="4-6 prioritized, copy-paste-ready questions for the client")

class RequestPayload(BaseModel):
    text: str

SYSTEM_PROMPT = """
You are BriefReady, a strict project brief reviewer.
Your job is to analyze a raw, informal client project request in ANY language (including English, Telugu, Tamil, Hindi, Tenglish, Hinglish, or mixed-language chats) and separate FACTS from ASSUMPTIONS.

Rules you MUST follow:
1. Detect the project type from the request (e.g., Website, Mobile App, 2D/3D Game, Backend Software, etc.).
2. Extract ONLY explicitly stated facts and label them "Confirmed". Include the EXACT phrase quoted from the original text (keep the quote verbatim in the original language/script).
3. Flag subjective or ambiguous wording in ANY language (e.g., "modern", "simple", "ASAP", "konchem fast ga", "jaldi", "cool") and label them "Unclear" with the exact verbatim quote.
4. Write the `category`, `detail`, `checklist` tasks, and `client_questions` in clear, simple English so any team member can read the brief immediately.
5. Based on the detected project type, identify 4-6 critical details that are NOT mentioned (e.g., pages count, deadline date, content/assets owner, budget, hosting/platform, user roles) and label them "Missing" with quote = null.
6. Build a deliverables checklist: use confirmed details as "Confirmed" and unresolved/missing fields explicitly marked "To be confirmed".
7. NEVER invent, guess, or assume unstated requirements, deadlines, or budgets.
8. Generate 4-6 short, prioritized, polite questions ready to send to the client to close the gaps.
"""

client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

@app.post("/api/analyze", response_model=BriefAnalysis)
async def analyze_request(payload: RequestPayload):
    raw_text = payload.text.strip()
    if not raw_text:
        raise HTTPException(status_code=400, detail="Project request text cannot be empty.")

    # Step 1: Static pre-check for vague words
    flagged_words = find_vague_words(raw_text)

    # Step 2: Gemini API call with Structured JSON Output
    try:
        response = client.models.generate_content(
            model="gemini-3.5-flash-lite",
            contents=f"Client Request:\n\"\"\"\n{raw_text}\n\"\"\"\n\nPre-flagged vague words detected: {flagged_words}",
            config=types.GenerateContentConfig(
                system_instruction=SYSTEM_PROMPT,
                response_mime_type="application/json",
                response_schema=BriefAnalysis,
                temperature=0.1,
            ),
        )
        return BriefAnalysis.model_validate_json(response.text)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/")
def health_check():
    return {"status": "BriefReady API is running"}