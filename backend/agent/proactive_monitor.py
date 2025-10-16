import asyncio
from datetime import datetime, timedelta
from typing import List, Dict, Any
from sqlalchemy.orm import Session
from ..main import SessionLocal, User, Assignment, AIRecommendation
from .core_agent import student_ai_assistant

class ProactiveMonitor:
    """
    Proactive monitoring system that runs background tasks to help students
    """
    
    def __init__(self):
        self.monitoring_active = False
        self.check_interval = 3600  # Check every hour
        self.last_check = {}  # Track last check time per user
    
    async def start_monitoring(self):
        """
        Start the proactive monitoring system
        """
        self.monitoring_active = True
        print("🤖 Proactive monitoring started...")
        
        while self.monitoring_active:
            try:
                await self._run_monitoring_cycle()
                await asyncio.sleep(self.check_interval)
            except Exception as e:
                print(f"Error in monitoring cycle: {e}")
                await asyncio.sleep(60)  # Wait 1 minute before retrying
    
    def stop_monitoring(self):
        """
        Stop the proactive monitoring system
        """
        self.monitoring_active = False
        print("🛑 Proactive monitoring stopped.")
    
    async def _run_monitoring_cycle(self):
        """
        Run a complete monitoring cycle for all users
        """
        db = SessionLocal()
        try:
            # Get all active users
            users = db.query(User).all()
            
            for user in users:
                try:
                    await self._monitor_user(user.id)
                except Exception as e:
                    print(f"Error monitoring user {user.id}: {e}")
                    continue
            
            print(f"✅ Monitoring cycle completed for {len(users)} users")
            
        finally:
            db.close()
    
    async def _monitor_user(self, user_id: int):
        """
        Monitor a specific user and generate proactive recommendations
        """
        now = datetime.utcnow()
        
        # Check if we've monitored this user recently
        last_check = self.last_check.get(user_id)
        if last_check and (now - last_check).total_seconds() < 1800:  # 30 minutes
            return
        
        self.last_check[user_id] = now
        
        # Run various monitoring checks
        await asyncio.gather(
            self._check_upcoming_deadlines(user_id),
            self._check_overdue_assignments(user_id),
            self._check_workload_balance(user_id),
            self._check_study_patterns(user_id),
            self._check_stress_indicators(user_id)
        )
    
    async def _check_upcoming_deadlines(self, user_id: int):
        """
        Check for upcoming deadlines and send proactive reminders
        """
        db = SessionLocal()
        try:
            now = datetime.utcnow()
            
            # Check for assignments due in next 24-48 hours
            upcoming_assignments = db.query(Assignment).filter(
                Assignment.user_id == user_id,
                Assignment.due_date >= now,
                Assignment.due_date <= now + timedelta(hours=48),
                Assignment.status != "completed"
            ).all()
            
            for assignment in upcoming_assignments:
                hours_until_due = (assignment.due_date - now).total_seconds() / 3600
                
                # Send different reminders based on time remaining
                if 20 <= hours_until_due <= 24:  # 20-24 hours before
                    await self._create_proactive_recommendation(
                        user_id,
                        "deadline_reminder",
                        f"Reminder: {assignment.title} due tomorrow",
                        f"Your assignment '{assignment.title}' is due in about {int(hours_until_due)} hours. "
                        f"Make sure you have enough time to complete and review it."
                    )
                elif 2 <= hours_until_due <= 4:  # 2-4 hours before
                    await self._create_proactive_recommendation(
                        user_id,
                        "urgent_deadline",
                        f"Urgent: {assignment.title} due soon",
                        f"Your assignment '{assignment.title}' is due in {int(hours_until_due)} hours! "
                        f"Focus on completing this assignment now."
                    )
        
        finally:
            db.close()
    
    async def _check_overdue_assignments(self, user_id: int):
        """
        Check for overdue assignments and provide guidance
        """
        db = SessionLocal()
        try:
            now = datetime.utcnow()
            
            overdue_assignments = db.query(Assignment).filter(
                Assignment.user_id == user_id,
                Assignment.due_date < now,
                Assignment.status != "completed"
            ).all()
            
            if len(overdue_assignments) > 0:
                overdue_count = len(overdue_assignments)
                most_overdue = min(overdue_assignments, key=lambda a: a.due_date)
                days_overdue = (now - most_overdue.due_date).days
                
                await self._create_proactive_recommendation(
                    user_id,
                    "overdue_alert",
                    f"Action needed: {overdue_count} overdue assignment(s)",
                    f"You have {overdue_count} overdue assignment(s). The most overdue is '{most_overdue.title}' "
                    f"which was due {days_overdue} days ago. Consider reaching out to your instructor to discuss options."
                )
        
        finally:
            db.close()
    
    async def _check_workload_balance(self, user_id: int):
        """
        Check workload balance and suggest optimizations
        """
        db = SessionLocal()
        try:
            now = datetime.utcnow()
            next_week = now + timedelta(days=7)
            
            # Get assignments due in the next week
            upcoming_assignments = db.query(Assignment).filter(
                Assignment.user_id == user_id,
                Assignment.due_date >= now,
                Assignment.due_date <= next_week,
                Assignment.status != "completed"
            ).all()
            
            if len(upcoming_assignments) >= 5:  # Heavy workload threshold
                total_hours = sum(a.estimated_hours or 3 for a in upcoming_assignments)
                
                await self._create_proactive_recommendation(
                    user_id,
                    "workload_warning",
                    "Heavy workload detected",
                    f"You have {len(upcoming_assignments)} assignments due in the next week, "
                    f"totaling approximately {total_hours:.1f} hours of work. "
                    f"Consider breaking these into smaller tasks and starting early to avoid stress."
                )
        
        finally:
            db.close()
    
    async def _check_study_patterns(self, user_id: int):
        """
        Analyze study patterns and suggest improvements
        """
        db = SessionLocal()
        try:
            # Check if user has scheduled study sessions
            now = datetime.utcnow()
            today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
            today_end = today_start + timedelta(days=1)
            
            from ..main import Schedule
            
            study_sessions_today = db.query(Schedule).filter(
                Schedule.user_id == user_id,
                Schedule.event_type == "study",
                Schedule.start_time >= today_start,
                Schedule.start_time < today_end
            ).count()
            
            # If no study sessions scheduled but assignments pending
            pending_assignments = db.query(Assignment).filter(
                Assignment.user_id == user_id,
                Assignment.status != "completed"
            ).count()
            
            if study_sessions_today == 0 and pending_assignments > 0:
                await self._create_proactive_recommendation(
                    user_id,
                    "study_scheduling",
                    "Schedule study time today",
                    f"You have {pending_assignments} pending assignment(s) but no study sessions scheduled for today. "
                    f"Consider blocking out some time for focused work to stay on track."
                )
        
        finally:
            db.close()
    
    async def _check_stress_indicators(self, user_id: int):
        """
        Monitor stress indicators and provide support
        """
        try:
            # Run AI analysis to check stress levels
            analysis_result = await student_ai_assistant.run_proactive_analysis(user_id)
            
            if analysis_result.get("success"):
                stress_indicators = analysis_result.get("analysis_result", {}).get("stress_indicators", {})
                stress_level = stress_indicators.get("stress_level", "unknown")
                
                if stress_level in ["high", "critical"]:
                    await self._create_proactive_recommendation(
                        user_id,
                        "stress_alert",
                        f"High stress level detected",
                        f"Your current stress level is {stress_level}. Consider taking breaks, "
                        f"practicing relaxation techniques, or reaching out for support. "
                        f"Remember that your well-being is more important than perfect grades."
                    )
        
        except Exception as e:
            print(f"Error checking stress indicators for user {user_id}: {e}")
    
    async def _create_proactive_recommendation(self, user_id: int, rec_type: str, title: str, content: str):
        """
        Create a proactive recommendation in the database
        """
        db = SessionLocal()
        try:
            # Check if similar recommendation already exists recently
            recent_cutoff = datetime.utcnow() - timedelta(hours=6)
            
            existing = db.query(AIRecommendation).filter(
                AIRecommendation.user_id == user_id,
                AIRecommendation.recommendation_type == rec_type,
                AIRecommendation.created_at >= recent_cutoff
            ).first()
            
            if existing:
                return  # Don't spam with similar recommendations
            
            # Create new recommendation
            recommendation = AIRecommendation(
                user_id=user_id,
                recommendation_type=rec_type,
                content=f"{title}: {content}"
            )
            
            db.add(recommendation)
            db.commit()
            
            print(f"📝 Created proactive recommendation for user {user_id}: {title}")
            
        finally:
            db.close()
    
    async def force_check_user(self, user_id: int):
        """
        Force an immediate check for a specific user
        """
        print(f"🔍 Running forced check for user {user_id}")
        await self._monitor_user(user_id)

# Global monitor instance
proactive_monitor = ProactiveMonitor()
