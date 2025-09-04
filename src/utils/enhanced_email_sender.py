"""
Enhanced Email Sender with Analytics Tracking

Extends the basic email sender with tracking pixels, click tracking, and analytics integration.
This is a non-breaking addition that works alongside the existing email sender.
"""

import re
import uuid
from typing import Optional, Dict, Any
from urllib.parse import quote

from .email_sender import EmailSender, email_sender
from ..services.analytics_storage import analytics_storage


class EnhancedEmailSender(EmailSender):
    def __init__(self):
        super().__init__()
        self.base_tracking_url = "http://localhost:8000"  # Should be configurable
    
    async def send_email_with_tracking(self, 
                                     to_email: str, 
                                     subject: str, 
                                     body: str, 
                                     provider: str = "auto",
                                     html_body: Optional[str] = None,
                                     provider_config: Optional[dict] = None,
                                     campaign_id: Optional[str] = None,
                                     enable_tracking: bool = True) -> Dict[str, Any]:
        """
        Send email with optional tracking capabilities
        
        Returns:
            Dict with success status, tracking_id, and other metadata
        """
        result = {
            'success': False,
            'tracking_id': None,
            'provider_used': provider,
            'message': '',
            'tracking_enabled': enable_tracking
        }
        
        try:
            # Create tracking record if enabled
            tracking_id = None
            if enable_tracking:
                tracking_id = analytics_storage.create_email_tracking(
                    to_email, 
                    subject, 
                    campaign_id
                )
                result['tracking_id'] = tracking_id
            
            # Prepare email content with tracking
            tracking_body = body
            tracking_html_body = html_body
            
            if enable_tracking and tracking_id:
                # Add tracking pixel and link tracking
                tracking_body, tracking_html_body = self._add_tracking_elements(
                    tracking_body, 
                    tracking_html_body, 
                    tracking_id
                )
            
            # Send email using parent class method
            success = await super().send_email(
                to_email, 
                subject, 
                tracking_body, 
                provider, 
                tracking_html_body, 
                provider_config
            )
            
            result['success'] = success
            result['message'] = "Email sent successfully" if success else "Failed to send email"
            
            # Update tracking record with send status
            if tracking_id:
                if success:
                    analytics_storage.add_email_event(tracking_id, 'delivered')
                else:
                    analytics_storage.add_email_event(tracking_id, 'failed')
                
                # Update campaign stats
                tracking_record = analytics_storage.get_email_tracking(tracking_id)
                if tracking_record and tracking_record.campaign_id:
                    analytics_storage.update_campaign_stats(tracking_record.campaign_id)
            
            return result
            
        except Exception as e:
            result['message'] = str(e)
            
            # Log failed send event if we have tracking
            if tracking_id:
                analytics_storage.add_email_event(tracking_id, 'failed', {'error': str(e)})
            
            return result
    
    def _add_tracking_elements(self, 
                             body: str, 
                             html_body: Optional[str], 
                             tracking_id: str) -> tuple[str, Optional[str]]:
        """Add tracking pixel and link tracking to email content"""
        
        # Add tracking pixel URL
        tracking_pixel_url = f"{self.base_tracking_url}/track/open/{tracking_id}"
        
        # Process plain text body
        tracked_body = self._add_tracking_to_text(body, tracking_id)
        
        # Process HTML body if provided
        tracked_html_body = html_body
        if html_body:
            tracked_html_body = self._add_tracking_to_html(html_body, tracking_id, tracking_pixel_url)
        else:
            # Convert plain text to HTML with tracking
            tracked_html_body = self._convert_text_to_html_with_tracking(tracked_body, tracking_pixel_url)
        
        return tracked_body, tracked_html_body
    
    def _add_tracking_to_text(self, body: str, tracking_id: str) -> str:
        """Add link tracking to plain text body"""
        # Find URLs in text and wrap them with tracking
        url_pattern = r'http[s]?://(?:[a-zA-Z]|[0-9]|[$-_@.&+]|[!*\\(\\),]|(?:%[0-9a-fA-F][0-9a-fA-F]))+'
        
        def replace_url(match):
            original_url = match.group(0)
            tracked_url = self._create_tracked_link(original_url, tracking_id)
            return tracked_url
        
        return re.sub(url_pattern, replace_url, body)
    
    def _add_tracking_to_html(self, html_body: str, tracking_id: str, tracking_pixel_url: str) -> str:
        """Add tracking pixel and link tracking to HTML body"""
        tracked_html = html_body
        
        # Add link tracking to existing <a> tags
        def replace_link(match):
            full_tag = match.group(0)
            href_match = re.search(r'href=["\']([^"\']+)["\']', full_tag)
            if href_match:
                original_url = href_match.group(1)
                tracked_url = self._create_tracked_link(original_url, tracking_id)
                return full_tag.replace(original_url, tracked_url)
            return full_tag
        
        tracked_html = re.sub(r'<a[^>]*href=[^>]*>[^<]*</a>', replace_link, tracked_html)
        
        # Add tracking pixel just before closing </body> tag or at the end
        tracking_pixel_html = f'<img src="{tracking_pixel_url}" width="1" height="1" style="display:none;" alt="" />'
        
        if '</body>' in tracked_html:
            tracked_html = tracked_html.replace('</body>', f'{tracking_pixel_html}</body>')
        else:
            tracked_html += tracking_pixel_html
        
        return tracked_html
    
    def _convert_text_to_html_with_tracking(self, text_body: str, tracking_pixel_url: str) -> str:
        """Convert plain text to HTML and add tracking"""
        # Basic text to HTML conversion
        html_body = text_body.replace('\n', '<br>\n')
        
        # Wrap in basic HTML structure
        html_body = f"""
        <html>
        <body>
        {html_body}
        <img src="{tracking_pixel_url}" width="1" height="1" style="display:none;" alt="" />
        </body>
        </html>
        """
        
        return html_body
    
    def _create_tracked_link(self, original_url: str, tracking_id: str) -> str:
        """Create a tracked version of a link"""
        encoded_url = quote(original_url, safe='')
        return f"{self.base_tracking_url}/track/click/{tracking_id}?url={encoded_url}"
    
    async def send_batch_emails_with_tracking(self, 
                                            email_requests: list,
                                            delay_seconds: int = 2,
                                            campaign_id: Optional[str] = None,
                                            enable_tracking: bool = True) -> Dict[str, Any]:
        """Send multiple emails with tracking"""
        import asyncio
        
        results = []
        total_sent = 0
        total_failed = 0
        tracking_ids = []
        
        for i, email_req in enumerate(email_requests):
            try:
                # Add delay between sends
                if i > 0:
                    await asyncio.sleep(delay_seconds)
                
                # Send with tracking
                result = await self.send_email_with_tracking(
                    email_req.to_email,
                    email_req.subject,
                    email_req.body,
                    email_req.provider,
                    getattr(email_req, 'html_body', None),
                    (email_req.provider_config.model_dump() if getattr(email_req, 'provider_config', None) else None),
                    campaign_id,
                    enable_tracking
                )
                
                if result['success']:
                    total_sent += 1
                    if result['tracking_id']:
                        tracking_ids.append(result['tracking_id'])
                else:
                    total_failed += 1
                
                results.append(result)
                
            except Exception as e:
                total_failed += 1
                results.append({
                    'success': False,
                    'message': str(e),
                    'tracking_id': None,
                    'tracking_enabled': enable_tracking
                })
        
        # Update campaign stats if applicable
        if campaign_id and enable_tracking:
            analytics_storage.update_campaign_stats(campaign_id)
        
        return {
            'total_sent': total_sent,
            'total_failed': total_failed,
            'results': results,
            'tracking_ids': tracking_ids,
            'campaign_id': campaign_id
        }


# Global instance
enhanced_email_sender = EnhancedEmailSender()


# === CONVENIENCE FUNCTIONS ===

async def send_tracked_email(to_email: str, 
                           subject: str, 
                           body: str, 
                           provider: str = "auto",
                           html_body: Optional[str] = None,
                           provider_config: Optional[dict] = None,
                           campaign_id: Optional[str] = None) -> Dict[str, Any]:
    """
    Convenience function to send a single email with tracking
    """
    return await enhanced_email_sender.send_email_with_tracking(
        to_email, subject, body, provider, html_body, provider_config, campaign_id, True
    )


async def send_untracked_email(to_email: str, 
                             subject: str, 
                             body: str, 
                             provider: str = "auto",
                             html_body: Optional[str] = None,
                             provider_config: Optional[dict] = None) -> bool:
    """
    Convenience function to send email without tracking (backward compatible)
    """
    result = await enhanced_email_sender.send_email_with_tracking(
        to_email, subject, body, provider, html_body, provider_config, None, False
    )
    return result['success']
