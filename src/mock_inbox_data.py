# Mock inbox data for email review feature
from datetime import datetime, timedelta
import random

MOCK_EMAILS = [
    {
        "id": "email_1",
        "from_email": "john.doe@techcorp.com",
        "from_name": "John Doe",
        "subject": "Partnership Opportunity with TechCorp",
        "received_at": (datetime.now() - timedelta(hours=2)).isoformat(),
        "body": """Hi there,

I hope this email finds you well. I'm reaching out from TechCorp to discuss a potential partnership opportunity.

We've been following your company's work and are impressed with your recent product launches. We believe there could be significant synergies between our organizations.

Would you be available for a brief call next week to explore this further?

Best regards,
John Doe
Business Development Manager
TechCorp Solutions""",
        "is_read": False,
        "critique": None
    },
    {
        "id": "email_2", 
        "from_email": "sarah.marketing@growthco.io",
        "from_name": "Sarah Chen",
        "subject": "Re: Marketing Collaboration Proposal",
        "received_at": (datetime.now() - timedelta(hours=5)).isoformat(),
        "body": """Hello,

Thank you for your proposal regarding the marketing collaboration. After reviewing the details with our team, we're interested in moving forward.

However, we have a few questions about the timeline and budget allocation. Could we schedule a meeting to discuss these details?

Also, we'd like to understand more about your team's experience with B2B SaaS companies in our industry.

Looking forward to your response.

Best,
Sarah Chen
Head of Marketing
GrowthCo""",
        "is_read": True,
        "critique": None
    },
    {
        "id": "email_3",
        "from_email": "mike.founder@startupxyz.com", 
        "from_name": "Mike Rodriguez",
        "subject": "Quick Question About Your Services",
        "received_at": (datetime.now() - timedelta(days=1)).isoformat(),
        "body": """Hi,

I came across your website and I'm interested in learning more about your services. 

Do you offer custom solutions for early-stage startups? We're looking for a partner who can help us scale our email marketing efforts.

Let me know if you have time for a quick chat this week.

Thanks!
Mike
Founder, StartupXYZ""",
        "is_read": True,
        "critique": None
    },
    {
        "id": "email_4",
        "from_email": "lisa.operations@enterprisecorp.com",
        "from_name": "Lisa Thompson", 
        "subject": "Follow-up on Enterprise Package Discussion",
        "received_at": (datetime.now() - timedelta(days=2)).isoformat(),
        "body": """Dear Team,

Following up on our conversation from last week regarding the enterprise package.

Our legal team has completed their review of the contract terms, and we're ready to proceed with the next steps. 

We do have one concern about the data security protocols outlined in section 4.2. Could you provide additional documentation on your compliance certifications?

Additionally, we'd like to discuss the implementation timeline. Our target go-live date is the first week of next month.

Please let me know when would be a good time to schedule a call with our technical team.

Best regards,
Lisa Thompson
Operations Director
EnterpriseCorp""",
        "is_read": False,
        "critique": None
    },
    {
        "id": "email_5",
        "from_email": "alex.sales@cloudtech.net",
        "from_name": "Alex Kim",
        "subject": "Special Offer - 30% Off Premium Features",
        "received_at": (datetime.now() - timedelta(days=3)).isoformat(),
        "body": """Hello!

I hope you're having a great week. I wanted to reach out personally to let you know about a special promotion we're running this month.

For a limited time, we're offering 30% off our premium features package. This includes:
- Advanced analytics dashboard
- Priority customer support  
- Custom integrations
- White-label options

This offer is valid until the end of the month. Would you be interested in a demo to see how these features could benefit your business?

Feel free to reply to this email or book a time directly on my calendar: [calendar link]

Cheers,
Alex Kim
Senior Sales Representative
CloudTech Solutions""",
        "is_read": True,
        "critique": None
    }
]

def get_mock_emails():
    """Return mock email data"""
    return MOCK_EMAILS

def get_email_by_id(email_id: str):
    """Get a specific email by ID"""
    for email in MOCK_EMAILS:
        if email["id"] == email_id:
            return email
    return None

def update_email_critique(email_id: str, critique: str):
    """Update the critique for a specific email"""
    for email in MOCK_EMAILS:
        if email["id"] == email_id:
            email["critique"] = critique
            return True
    return False
