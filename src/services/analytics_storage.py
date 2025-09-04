"""
Analytics Storage Service

Handles storage and retrieval of email analytics data using JSON files.
This service is designed to be non-breaking and can be easily replaced with a database later.
"""

import json
import os
from datetime import datetime, timedelta
from typing import List, Dict, Any, Optional
from pathlib import Path
import uuid

from ..models import (
    EmailTracking, EmailEvent, CampaignAnalytics, 
    AnalyticsDashboard, TrackEmailEventRequest
)


class AnalyticsStorage:
    def __init__(self, data_dir: str = "data"):
        self.data_dir = Path(data_dir)
        self.data_dir.mkdir(exist_ok=True)
        
        # Storage files
        self.email_tracking_file = self.data_dir / "email_tracking.json"
        self.campaigns_file = self.data_dir / "campaigns.json"
        self.events_file = self.data_dir / "email_events.json"
        
        # Initialize files if they don't exist
        self._initialize_storage()
    
    def _initialize_storage(self):
        """Initialize storage files with empty data if they don't exist"""
        files_to_init = [
            (self.email_tracking_file, []),
            (self.campaigns_file, {}),
            (self.events_file, [])
        ]
        
        for file_path, default_data in files_to_init:
            if not file_path.exists():
                self._write_json(file_path, default_data)
    
    def _read_json(self, file_path: Path) -> Any:
        """Safely read JSON file"""
        try:
            with open(file_path, 'r') as f:
                return json.load(f)
        except (FileNotFoundError, json.JSONDecodeError):
            return [] if 'events' in str(file_path) or 'tracking' in str(file_path) else {}
    
    def _write_json(self, file_path: Path, data: Any):
        """Safely write JSON file"""
        with open(file_path, 'w') as f:
            json.dump(data, f, indent=2, default=str)
    
    # === EMAIL TRACKING ===
    
    def create_email_tracking(self, 
                            prospect_email: str, 
                            subject: str, 
                            campaign_id: Optional[str] = None) -> str:
        """Create a new email tracking record"""
        tracking_id = str(uuid.uuid4())
        
        tracking_record = EmailTracking(
            tracking_id=tracking_id,
            campaign_id=campaign_id,
            prospect_email=prospect_email,
            subject=subject,
            sent_at=datetime.now()
        )
        
        # Load existing data
        tracking_data = self._read_json(self.email_tracking_file)
        
        # Add new record
        tracking_data.append(tracking_record.model_dump(mode='json'))
        
        # Save
        self._write_json(self.email_tracking_file, tracking_data)
        
        # Add initial 'sent' event
        self.add_email_event(tracking_id, 'sent')
        
        return tracking_id
    
    def add_email_event(self, tracking_id: str, event_type: str, metadata: Optional[Dict[str, Any]] = None):
        """Add an event to email tracking"""
        event = EmailEvent(
            event_type=event_type,
            timestamp=datetime.now(),
            metadata=metadata or {}
        )
        
        # Update tracking record
        tracking_data = self._read_json(self.email_tracking_file)
        
        for record in tracking_data:
            if record['tracking_id'] == tracking_id:
                # Add event
                if 'events' not in record:
                    record['events'] = []
                record['events'].append(event.model_dump(mode='json'))
                
                # Update counters
                if event_type == 'opened':
                    record['open_count'] = record.get('open_count', 0) + 1
                elif event_type == 'clicked':
                    record['click_count'] = record.get('click_count', 0) + 1
                elif event_type == 'replied':
                    record['replied'] = True
                elif event_type == 'bounced':
                    record['bounced'] = True
                
                break
        
        self._write_json(self.email_tracking_file, tracking_data)
        
        # Also log to events file for easy querying
        events_data = self._read_json(self.events_file)
        events_data.append({
            'tracking_id': tracking_id,
            'event_type': event_type,
            'timestamp': event.timestamp.isoformat(),
            'metadata': metadata or {}
        })
        self._write_json(self.events_file, events_data)
    
    def get_email_tracking(self, tracking_id: str) -> Optional[EmailTracking]:
        """Get email tracking record by ID"""
        tracking_data = self._read_json(self.email_tracking_file)
        
        for record in tracking_data:
            if record['tracking_id'] == tracking_id:
                return EmailTracking(**record)
        
        return None
    
    # === CAMPAIGN ANALYTICS ===
    
    def create_campaign(self, name: str) -> str:
        """Create a new campaign"""
        campaign_id = str(uuid.uuid4())
        
        campaign = CampaignAnalytics(
            campaign_id=campaign_id,
            name=name,
            created_at=datetime.now()
        )
        
        campaigns_data = self._read_json(self.campaigns_file)
        campaigns_data[campaign_id] = campaign.model_dump(mode='json')
        self._write_json(self.campaigns_file, campaigns_data)
        
        return campaign_id
    
    def update_campaign_stats(self, campaign_id: str):
        """Recalculate campaign statistics"""
        tracking_data = self._read_json(self.email_tracking_file)
        campaigns_data = self._read_json(self.campaigns_file)
        
        if campaign_id not in campaigns_data:
            return
        
        # Filter emails for this campaign
        campaign_emails = [r for r in tracking_data if r.get('campaign_id') == campaign_id]
        
        if not campaign_emails:
            return
        
        # Calculate stats
        total_sent = len(campaign_emails)
        total_opened = sum(1 for e in campaign_emails if e.get('open_count', 0) > 0)
        total_clicked = sum(1 for e in campaign_emails if e.get('click_count', 0) > 0)
        total_replied = sum(1 for e in campaign_emails if e.get('replied', False))
        total_bounced = sum(1 for e in campaign_emails if e.get('bounced', False))
        
        # Update campaign record
        campaign = campaigns_data[campaign_id]
        campaign.update({
            'total_sent': total_sent,
            'total_delivered': total_sent - total_bounced,
            'total_opened': total_opened,
            'total_clicked': total_clicked,
            'total_replied': total_replied,
            'total_bounced': total_bounced,
            'open_rate': (total_opened / total_sent * 100) if total_sent > 0 else 0,
            'click_rate': (total_clicked / total_sent * 100) if total_sent > 0 else 0,
            'reply_rate': (total_replied / total_sent * 100) if total_sent > 0 else 0,
            'bounce_rate': (total_bounced / total_sent * 100) if total_sent > 0 else 0,
        })
        
        self._write_json(self.campaigns_file, campaigns_data)
    
    def get_campaign(self, campaign_id: str) -> Optional[CampaignAnalytics]:
        """Get campaign by ID"""
        campaigns_data = self._read_json(self.campaigns_file)
        
        if campaign_id in campaigns_data:
            return CampaignAnalytics(**campaigns_data[campaign_id])
        
        return None
    
    def get_all_campaigns(self) -> List[CampaignAnalytics]:
        """Get all campaigns"""
        campaigns_data = self._read_json(self.campaigns_file)
        return [CampaignAnalytics(**c) for c in campaigns_data.values()]
    
    # === DASHBOARD ANALYTICS ===
    
    def get_dashboard_data(self, days: int = 30) -> AnalyticsDashboard:
        """Get dashboard analytics data"""
        tracking_data = self._read_json(self.email_tracking_file)
        campaigns_data = self._read_json(self.campaigns_file)
        
        # Filter recent data
        cutoff_date = datetime.now() - timedelta(days=days)
        recent_tracking = [
            r for r in tracking_data 
            if datetime.fromisoformat(r['sent_at'].replace('Z', '+00:00')) > cutoff_date
        ]
        
        # Calculate overall stats
        total_sent = len(recent_tracking)
        total_opened = sum(1 for e in recent_tracking if e.get('open_count', 0) > 0)
        total_replied = sum(1 for e in recent_tracking if e.get('replied', False))
        
        overall_open_rate = (total_opened / total_sent * 100) if total_sent > 0 else 0
        overall_reply_rate = (total_replied / total_sent * 100) if total_sent > 0 else 0
        
        # Get recent campaigns
        recent_campaigns = [
            CampaignAnalytics(**c) for c in campaigns_data.values()
            if datetime.fromisoformat(c['created_at'].replace('Z', '+00:00')) > cutoff_date
        ]
        
        # Top performing subjects
        subject_performance = {}
        for record in recent_tracking:
            subject = record['subject']
            if subject not in subject_performance:
                subject_performance[subject] = {'sent': 0, 'opened': 0, 'replied': 0}
            
            subject_performance[subject]['sent'] += 1
            if record.get('open_count', 0) > 0:
                subject_performance[subject]['opened'] += 1
            if record.get('replied', False):
                subject_performance[subject]['replied'] += 1
        
        top_subjects = []
        for subject, stats in subject_performance.items():
            open_rate = (stats['opened'] / stats['sent'] * 100) if stats['sent'] > 0 else 0
            reply_rate = (stats['replied'] / stats['sent'] * 100) if stats['sent'] > 0 else 0
            top_subjects.append({
                'subject': subject,
                'sent': stats['sent'],
                'open_rate': open_rate,
                'reply_rate': reply_rate
            })
        
        top_subjects.sort(key=lambda x: x['open_rate'], reverse=True)
        
        # Engagement trends (daily data for the past week)
        engagement_trends = []
        for i in range(7):
            date = datetime.now() - timedelta(days=i)
            day_start = date.replace(hour=0, minute=0, second=0, microsecond=0)
            day_end = day_start + timedelta(days=1)
            
            day_tracking = [
                r for r in tracking_data
                if day_start <= datetime.fromisoformat(r['sent_at'].replace('Z', '+00:00')) < day_end
            ]
            
            day_sent = len(day_tracking)
            day_opened = sum(1 for e in day_tracking if e.get('open_count', 0) > 0)
            
            engagement_trends.append({
                'date': date.strftime('%Y-%m-%d'),
                'sent': day_sent,
                'opened': day_opened,
                'open_rate': (day_opened / day_sent * 100) if day_sent > 0 else 0
            })
        
        return AnalyticsDashboard(
            total_campaigns=len(campaigns_data),
            total_emails_sent=total_sent,
            overall_open_rate=overall_open_rate,
            overall_reply_rate=overall_reply_rate,
            recent_campaigns=recent_campaigns[:5],
            top_performing_subjects=top_subjects[:10],
            engagement_trends=engagement_trends
        )
    
    # === UTILITY METHODS ===
    
    def get_tracking_by_prospect(self, prospect_email: str) -> List[EmailTracking]:
        """Get all tracking records for a prospect"""
        tracking_data = self._read_json(self.email_tracking_file)
        return [
            EmailTracking(**r) for r in tracking_data 
            if r['prospect_email'] == prospect_email
        ]
    
    def cleanup_old_data(self, days: int = 90):
        """Clean up tracking data older than specified days"""
        cutoff_date = datetime.now() - timedelta(days=days)
        
        # Clean tracking data
        tracking_data = self._read_json(self.email_tracking_file)
        filtered_tracking = [
            r for r in tracking_data
            if datetime.fromisoformat(r['sent_at'].replace('Z', '+00:00')) > cutoff_date
        ]
        self._write_json(self.email_tracking_file, filtered_tracking)
        
        # Clean events data
        events_data = self._read_json(self.events_file)
        filtered_events = [
            e for e in events_data
            if datetime.fromisoformat(e['timestamp'].replace('Z', '+00:00')) > cutoff_date
        ]
        self._write_json(self.events_file, filtered_events)


# Global instance
analytics_storage = AnalyticsStorage()
