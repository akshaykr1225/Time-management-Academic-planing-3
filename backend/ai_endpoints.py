from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from main import get_db, User
from langgraph_workflow import student_agent
from typing import Dict

router = APIRouter(prefix="/ai", tags=["AI Agent"])

@router.post("/analyze/{user_id}")
async def run_ai_analysis(user_id: int, db: Session = Depends(get_db)) -> Dict:
    """Run AI analysis for a specific user"""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    try:
        result = student_agent.run_analysis(user_id)
        return {
            "status": "success",
            "workload_analysis": result.get("current_workload", {}),
            "recommendations": result.get("recommendations", []),
            "schedule_suggestions": result.get("schedule_recommendations", [])
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI analysis failed: {str(e)}")

@router.get("/recommendations/{user_id}")
async def get_ai_recommendations(user_id: int, db: Session = Depends(get_db)):
    """Get latest AI recommendations for user"""
    from main import AIRecommendation
    
    recommendations = db.query(AIRecommendation).filter(
        AIRecommendation.user_id == user_id,
        AIRecommendation.is_read == False
    ).order_by(AIRecommendation.created_at.desc()).all()
    
    return recommendations

@router.put("/recommendations/{rec_id}/read")
async def mark_recommendation_read(rec_id: int, db: Session = Depends(get_db)):
    """Mark a recommendation as read"""
    from main import AIRecommendation
    
    rec = db.query(AIRecommendation).filter(AIRecommendation.id == rec_id).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Recommendation not found")
    
    rec.is_read = True
    db.commit()
    return {"status": "marked as read"}
