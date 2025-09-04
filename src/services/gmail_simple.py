"""
Simplified Gmail Service for Inbox Review
"""
import os
import base64
import json
from typing import List, Dict, Any, Optional
import httpx
from ..config import GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET

class GmailSimpleService:
    """Simplified Gmail service for inbox review"""
    
    def __init__(self):
        self.client_id = GMAIL_CLIENT_ID
        self.client_secret = GMAIL_CLIENT_SECRET
        self.access_token = None
        self.refresh_token = None
        self._authenticated = False
        self.token_file = "gmail_tokens.json"
        self._load_tokens()
        
    def _load_tokens(self):
        """Load tokens from file"""
        try:
            if os.path.exists(self.token_file):
                with open(self.token_file, 'r') as f:
                    tokens = json.load(f)
                    self.access_token = tokens.get('access_token')
                    self.refresh_token = tokens.get('refresh_token')
                    if self.access_token:
                        self._authenticated = True
        except Exception as e:
            print(f"Error loading Gmail tokens: {e}")
    
    def _save_tokens(self):
        """Save tokens to file"""
        try:
            tokens = {
                'access_token': self.access_token,
                'refresh_token': self.refresh_token
            }
            with open(self.token_file, 'w') as f:
                json.dump(tokens, f)
        except Exception as e:
            print(f"Error saving Gmail tokens: {e}")
    
    def set_tokens(self, access_token: str, refresh_token: str = None):
        """Set access and refresh tokens"""
        self.access_token = access_token
        if refresh_token:
            self.refresh_token = refresh_token
        self._authenticated = True
        self._save_tokens()
            
    def is_authenticated(self) -> bool:
        """Check if service is authenticated"""
        return self._authenticated and bool(self.access_token)
    
    def disconnect(self):
        """Disconnect Gmail service"""
        self.access_token = None
        self.refresh_token = None
        self._authenticated = False
        try:
            if os.path.exists(self.token_file):
                os.remove(self.token_file)
        except Exception as e:
            print(f"Error removing token file: {e}")
        
    async def get_inbox_emails(self, max_results: int = 50) -> List[Dict[str, Any]]:
        """Get emails from Gmail inbox only (not promotions, labels, etc.)"""
        if not self.access_token:
            raise ValueError("Not authenticated")
            
        headers = {
            'Authorization': f'Bearer {self.access_token}',
            'Content-Type': 'application/json'
        }
        
        # Get messages list from INBOX only (exclude promotions, social, updates, forums)
        # This query ensures we only get emails that are actually in the main inbox
        query = "in:inbox -in:promotions -in:social -in:updates -in:forums"
        url = f"https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults={max_results}&q={query}"
        
        try:
            async with httpx.AsyncClient() as client:
                response = await client.get(url, headers=headers)
                
                if response.status_code == 401:
                    self.disconnect()
                    raise ValueError("Gmail authentication expired. Please reconnect.")
                
                response.raise_for_status()
                
                messages_data = response.json()
                messages = messages_data.get('messages', [])
                
                # Get full message details
                email_list = []
                for msg in messages[:max_results]:
                    try:
                        email_detail = await self._get_message_detail(msg['id'])
                        if email_detail:
                            email_list.append(email_detail)
                    except Exception as e:
                        continue
                        
                return email_list
                
        except httpx.HTTPStatusError as e:
            if e.response.status_code == 401:
                self.disconnect()
                raise ValueError("Gmail authentication expired. Please reconnect.")
            raise
        except Exception as e:
            raise
            
    async def _get_message_detail(self, message_id: str) -> Optional[Dict[str, Any]]:
        """Get detailed message information"""
        if not self.access_token:
            return None
            
        headers = {
            'Authorization': f'Bearer {self.access_token}',
            'Content-Type': 'application/json'
        }
        
        url = f"https://gmail.googleapis.com/gmail/v1/users/me/messages/{message_id}"
        
        async with httpx.AsyncClient() as client:
            response = await client.get(url, headers=headers)
            response.raise_for_status()
            
            message_data = response.json()
            return self._extract_email_content(message_data)
            
    def _extract_email_content(self, message_data: Dict[str, Any]) -> Dict[str, Any]:
        """Extract email content from Gmail message"""
        headers = message_data.get('payload', {}).get('headers', [])
        
        # Extract basic info
        subject = next((h['value'] for h in headers if h['name'].lower() == 'subject'), 'No Subject')
        from_header = next((h['value'] for h in headers if h['name'].lower() == 'from'), 'Unknown')
        date_header = next((h['value'] for h in headers if h['name'].lower() == 'date'), '')
        
        # Parse from header
        from_name = from_header
        from_email = from_header
        if '<' in from_header and '>' in from_header:
            from_name = from_header.split('<')[0].strip().strip('"')
            from_email = from_header.split('<')[1].split('>')[0]
            
        # Extract body
        body = self._extract_body(message_data.get('payload', {}))
        
        return {
            'id': message_data.get('id'),
            'subject': subject,
            'from': from_email,
            'fromName': from_name,
            'body': body,
            'receivedAt': date_header,
            'isRead': not message_data.get('labelIds', []).__contains__('UNREAD')
        }
        
    def _extract_body(self, payload: Dict[str, Any]) -> str:
        """Extract email body from payload"""
        if 'body' in payload and payload['body'].get('data'):
            try:
                return self._decode_base64(payload['body']['data'])
            except:
                pass
                
        if 'parts' in payload:
            for part in payload['parts']:
                if part.get('mimeType') == 'text/plain':
                    if part.get('body', {}).get('data'):
                        try:
                            return self._decode_base64(part['body']['data'])
                        except:
                            pass
                            
        return "No readable content"
        
    def _decode_base64(self, data: str) -> str:
        """Decode base64 data"""
        try:
            # Add padding if needed
            missing_padding = len(data) % 4
            if missing_padding:
                data += '=' * (4 - missing_padding)
            return base64.urlsafe_b64decode(data).decode('utf-8')
        except:
            return "Error decoding content"

# Global instance - singleton pattern
_gmail_service_instance = None

def get_gmail_service():
    """Get the global Gmail service instance"""
    global _gmail_service_instance
    if _gmail_service_instance is None:
        _gmail_service_instance = GmailSimpleService()
    return _gmail_service_instance

# For backward compatibility
gmail_simple_service = get_gmail_service()
