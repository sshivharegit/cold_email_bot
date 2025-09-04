"""
Enhanced Research Agent

Extends the basic research agent with social media intelligence, company insights,
and advanced personalization opportunities. All features are optional and non-breaking.
"""

import asyncio
import re
from typing import List, Optional, Dict, Any
from datetime import datetime, timedelta

from ..models import (
    ClientProfile, SocialIntelligence, CompanyIntelligence, 
    EnhancedResearchResult
)
from ..utils.llm import llm_chat, llm_chat_with_fallback
from ..utils.web import fetch_and_extract
from .research import run_research_agent


class EnhancedResearchAgent:
    def __init__(self):
        self.social_intel_system = (
            "You are a social media intelligence analyst. Extract key professional insights "
            "from social media content including recent posts, job changes, shared connections, "
            "and professional activities. Focus on business-relevant information that could "
            "help personalize outreach. Be professional and respectful of privacy."
        )
        
        self.company_intel_system = (
            "You are a company intelligence analyst. Analyze company information to identify "
            "recent news, funding, growth signals, tech stack, hiring patterns, and competitive "
            "positioning. Focus on actionable insights for business outreach. Provide concrete "
            "facts with confidence levels."
        )
    
    async def run_enhanced_research(self, 
                                  profile: ClientProfile, 
                                  links: List[str]) -> EnhancedResearchResult:
        """
        Run enhanced research combining basic research with social and company intelligence
        """
        # Always run basic research first (using existing agent)
        basic_research = await run_research_agent(profile, links)
        
        # Initialize result with basic research
        result = EnhancedResearchResult(
            basic_research=basic_research,
            research_confidence_score=0.5  # Base score
        )
        
        # Run enhanced intelligence gathering in parallel
        tasks = []
        
        # Social intelligence (if we have person info)
        if profile.name or profile.email:
            tasks.append(self._gather_social_intelligence(profile, links))
        
        # Company intelligence (if we have company info)
        if profile.company:
            tasks.append(self._gather_company_intelligence(profile, links))
        
        # Execute intelligence gathering
        if tasks:
            intelligence_results = await asyncio.gather(*tasks, return_exceptions=True)
            
            # Process results
            for i, intel_result in enumerate(intelligence_results):
                if isinstance(intel_result, Exception):
                    print(f"Enhanced research task {i} failed: {intel_result}")
                    continue
                
                if isinstance(intel_result, SocialIntelligence):
                    result.social_intelligence = intel_result
                elif isinstance(intel_result, CompanyIntelligence):
                    result.company_intelligence = intel_result
        
        # Generate key insights and personalization opportunities
        result.key_insights = await self._extract_key_insights(result)
        result.personalization_opportunities = await self._identify_personalization_opportunities(result)
        
        # Calculate confidence score
        result.research_confidence_score = self._calculate_confidence_score(result)
        
        return result
    
    async def _gather_social_intelligence(self, 
                                        profile: ClientProfile, 
                                        links: List[str]) -> SocialIntelligence:
        """Gather social media and professional intelligence"""
        social_intel = SocialIntelligence()
        
        try:
            # Look for LinkedIn profile URL in links or construct one
            linkedin_url = self._find_linkedin_url(links, profile)
            if linkedin_url:
                social_intel.linkedin_profile = linkedin_url
            
            # Extract social content from provided links
            social_content = await self._extract_social_content(links)
            
            if social_content:
                # Analyze social content with LLM
                prompt = f"""
                Analyze this social/professional content for: {profile.name or 'Unknown'} at {profile.company or 'Unknown company'}
                
                Content:
                {social_content[:2000]}
                
                Extract:
                1. Recent professional posts or activities (last 3 months)
                2. Any job changes or career updates
                3. Professional interests and expertise areas
                4. Industry involvement or thought leadership
                
                Provide a brief summary focusing on business-relevant insights.
                """
                
                analysis = await llm_chat_with_fallback(
                    self.social_intel_system, 
                    prompt, 
                    temperature=0.3
                )
                
                social_intel.social_activity_summary = analysis
                
                # Extract specific elements
                social_intel.recent_posts = self._extract_recent_posts(social_content)
                social_intel.recent_job_changes = self._extract_job_changes(analysis)
        
        except Exception as e:
            print(f"Social intelligence gathering failed: {e}")
        
        return social_intel
    
    async def _gather_company_intelligence(self, 
                                         profile: ClientProfile, 
                                         links: List[str]) -> CompanyIntelligence:
        """Gather company intelligence and insights"""
        company_intel = CompanyIntelligence()
        
        try:
            # Extract company content from links
            company_content = await self._extract_company_content(links, profile.company)
            
            if company_content:
                # Analyze company content with LLM
                prompt = f"""
                Analyze this company information for: {profile.company}
                
                Content:
                {company_content[:3000]}
                
                Extract and categorize:
                1. Recent news and announcements (last 6 months)
                2. Funding information or financial updates
                3. Technology stack and tools mentioned
                4. Hiring patterns and job openings
                5. Growth signals and expansion plans
                6. Market positioning and competitive advantages
                
                Provide structured insights with confidence levels.
                """
                
                analysis = await llm_chat_with_fallback(
                    self.company_intel_system, 
                    prompt, 
                    temperature=0.2
                )
                
                # Parse analysis into structured data
                company_intel.recent_news = self._extract_recent_news(analysis)
                company_intel.funding_info = self._extract_funding_info(analysis)
                company_intel.tech_stack = self._extract_tech_stack(analysis)
                company_intel.hiring_patterns = self._extract_hiring_patterns(analysis)
                company_intel.growth_signals = self._extract_growth_signals(analysis)
                company_intel.competitor_analysis = self._extract_competitor_analysis(analysis)
        
        except Exception as e:
            print(f"Company intelligence gathering failed: {e}")
        
        return company_intel
    
    async def _extract_key_insights(self, result: EnhancedResearchResult) -> List[str]:
        """Extract key insights from all research data"""
        insights = []
        
        try:
            # Combine all research data
            combined_data = f"""
            Basic Research: {result.basic_research}
            
            Social Intelligence: {result.social_intelligence.social_activity_summary if result.social_intelligence else 'Not available'}
            
            Company Intelligence: Recent news: {result.company_intelligence.recent_news if result.company_intelligence else 'Not available'}
            Growth signals: {result.company_intelligence.growth_signals if result.company_intelligence else 'Not available'}
            """
            
            prompt = f"""
            Based on this research data, identify the top 3-5 key insights that would be most valuable for personalizing a cold email outreach.
            
            Research Data:
            {combined_data[:2000]}
            
            Focus on:
            - Recent changes or developments
            - Pain points or challenges
            - Growth opportunities
            - Timely hooks or conversation starters
            
            Return as a simple list of insights, each on a new line starting with "- "
            """
            
            response = await llm_chat_with_fallback(
                "You are a sales intelligence analyst focused on actionable insights for outreach.",
                prompt,
                temperature=0.3
            )
            
            # Parse insights from response
            lines = response.split('\n')
            for line in lines:
                line = line.strip()
                if line.startswith('- ') and len(line) > 5:
                    insights.append(line[2:].strip())
        
        except Exception as e:
            print(f"Key insights extraction failed: {e}")
        
        return insights[:5]  # Limit to top 5
    
    async def _identify_personalization_opportunities(self, result: EnhancedResearchResult) -> List[str]:
        """Identify specific personalization opportunities"""
        opportunities = []
        
        try:
            # Look for personalization hooks in research data
            if result.social_intelligence and result.social_intelligence.recent_posts:
                opportunities.extend([
                    f"Recent social activity: {post[:100]}..." 
                    for post in result.social_intelligence.recent_posts[:2]
                ])
            
            if result.company_intelligence:
                if result.company_intelligence.recent_news:
                    opportunities.extend([
                        f"Recent company news: {news[:100]}..." 
                        for news in result.company_intelligence.recent_news[:2]
                    ])
                
                if result.company_intelligence.growth_signals:
                    opportunities.extend([
                        f"Growth signal: {signal[:100]}..." 
                        for signal in result.company_intelligence.growth_signals[:2]
                    ])
            
            # Add timing-based opportunities
            if result.social_intelligence and result.social_intelligence.recent_job_changes:
                opportunities.append("Recent job change - good timing for new solutions")
            
            # Extract from basic research
            basic_lower = result.basic_research.lower()
            if any(keyword in basic_lower for keyword in ['hiring', 'expanding', 'growing']):
                opportunities.append("Company appears to be in growth phase")
            
            if any(keyword in basic_lower for keyword in ['funding', 'raised', 'investment']):
                opportunities.append("Recent funding activity - potential budget availability")
        
        except Exception as e:
            print(f"Personalization opportunities identification failed: {e}")
        
        return opportunities[:5]  # Limit to top 5
    
    def _calculate_confidence_score(self, result: EnhancedResearchResult) -> float:
        """Calculate research confidence score based on available data"""
        score = 0.5  # Base score
        
        # Basic research quality
        if len(result.basic_research) > 200:
            score += 0.1
        if len(result.basic_research) > 500:
            score += 0.1
        
        # Social intelligence bonus
        if result.social_intelligence:
            if result.social_intelligence.linkedin_profile:
                score += 0.1
            if result.social_intelligence.social_activity_summary:
                score += 0.1
            if result.social_intelligence.recent_posts:
                score += 0.05
        
        # Company intelligence bonus
        if result.company_intelligence:
            if result.company_intelligence.recent_news:
                score += 0.1
            if result.company_intelligence.growth_signals:
                score += 0.05
            if result.company_intelligence.tech_stack:
                score += 0.05
        
        # Key insights bonus
        score += min(len(result.key_insights) * 0.03, 0.15)
        
        return min(score, 1.0)  # Cap at 1.0
    
    # === UTILITY METHODS ===
    
    def _find_linkedin_url(self, links: List[str], profile: ClientProfile) -> Optional[str]:
        """Find LinkedIn profile URL in links or construct one"""
        # Look for LinkedIn URLs in provided links
        for link in links:
            if 'linkedin.com' in link.lower() and '/in/' in link.lower():
                return link
        
        # Could potentially construct LinkedIn URL from name/company
        # But we'll be conservative and not guess
        return None
    
    async def _extract_social_content(self, links: List[str]) -> str:
        """Extract social media content from links"""
        social_content = ""
        
        social_domains = ['linkedin.com', 'twitter.com', 'x.com']
        social_links = [
            link for link in links 
            if any(domain in link.lower() for domain in social_domains)
        ]
        
        if social_links:
            try:
                texts = await fetch_and_extract(social_links)
                social_content = "\n---\n".join(texts[:2])  # Limit to first 2 social links
            except Exception as e:
                print(f"Failed to extract social content: {e}")
        
        return social_content
    
    async def _extract_company_content(self, links: List[str], company_name: Optional[str]) -> str:
        """Extract company-related content from links"""
        company_content = ""
        
        # Prioritize official company websites and news
        company_links = []
        news_links = []
        
        for link in links:
            link_lower = link.lower()
            if company_name and company_name.lower().replace(' ', '') in link_lower.replace(' ', ''):
                company_links.append(link)
            elif any(domain in link_lower for domain in ['news', 'press', 'techcrunch', 'bloomberg']):
                news_links.append(link)
        
        # Prioritize company links, then news
        priority_links = company_links[:2] + news_links[:2]
        
        if priority_links:
            try:
                texts = await fetch_and_extract(priority_links)
                company_content = "\n---\n".join(texts)
            except Exception as e:
                print(f"Failed to extract company content: {e}")
        
        return company_content
    
    def _extract_recent_posts(self, content: str) -> List[str]:
        """Extract recent posts from social content"""
        # Simple extraction - look for post-like patterns
        posts = []
        
        # Split by common separators and look for post-like content
        segments = re.split(r'\n---\n|\n\n\n', content)
        
        for segment in segments[:5]:  # Limit to 5 segments
            if 50 < len(segment) < 300 and not segment.startswith('http'):
                posts.append(segment.strip())
        
        return posts
    
    def _extract_job_changes(self, analysis: str) -> Optional[Dict[str, Any]]:
        """Extract job change information from analysis"""
        analysis_lower = analysis.lower()
        
        # Look for job change indicators
        job_indicators = ['new role', 'joined', 'started at', 'recently moved', 'new position']
        
        if any(indicator in analysis_lower for indicator in job_indicators):
            return {
                'detected': True,
                'timeframe': 'recent',
                'source': 'social_analysis'
            }
        
        return None
    
    def _extract_recent_news(self, analysis: str) -> List[str]:
        """Extract recent news from company analysis"""
        news_items = []
        
        # Look for news-like patterns in the analysis
        lines = analysis.split('\n')
        for line in lines:
            line = line.strip()
            if (any(keyword in line.lower() for keyword in ['announced', 'launches', 'raises', 'expands']) 
                and len(line) > 30):
                news_items.append(line)
        
        return news_items[:3]  # Limit to 3 items
    
    def _extract_funding_info(self, analysis: str) -> Optional[Dict[str, Any]]:
        """Extract funding information from analysis"""
        analysis_lower = analysis.lower()
        
        funding_keywords = ['funding', 'raised', 'investment', 'series', 'round', 'valuation']
        
        if any(keyword in analysis_lower for keyword in funding_keywords):
            return {
                'detected': True,
                'source': 'company_analysis'
            }
        
        return None
    
    def _extract_tech_stack(self, analysis: str) -> List[str]:
        """Extract technology stack from analysis"""
        tech_terms = []
        
        # Common tech keywords to look for
        tech_keywords = [
            'python', 'javascript', 'react', 'node', 'aws', 'azure', 'google cloud',
            'salesforce', 'hubspot', 'slack', 'zoom', 'microsoft', 'oracle',
            'kubernetes', 'docker', 'api', 'microservices', 'ai', 'machine learning'
        ]
        
        analysis_lower = analysis.lower()
        for keyword in tech_keywords:
            if keyword in analysis_lower:
                tech_terms.append(keyword.title())
        
        return list(set(tech_terms))  # Remove duplicates
    
    def _extract_hiring_patterns(self, analysis: str) -> List[str]:
        """Extract hiring patterns from analysis"""
        hiring_signals = []
        
        hiring_keywords = ['hiring', 'jobs', 'careers', 'positions', 'openings', 'recruiting']
        
        lines = analysis.split('\n')
        for line in lines:
            line_lower = line.lower()
            if any(keyword in line_lower for keyword in hiring_keywords) and len(line) > 20:
                hiring_signals.append(line.strip())
        
        return hiring_signals[:3]  # Limit to 3 signals
    
    def _extract_growth_signals(self, analysis: str) -> List[str]:
        """Extract growth signals from analysis"""
        growth_signals = []
        
        growth_keywords = ['growth', 'expansion', 'scaling', 'new market', 'international', 'partnership']
        
        lines = analysis.split('\n')
        for line in lines:
            line_lower = line.lower()
            if any(keyword in line_lower for keyword in growth_keywords) and len(line) > 20:
                growth_signals.append(line.strip())
        
        return growth_signals[:3]  # Limit to 3 signals
    
    def _extract_competitor_analysis(self, analysis: str) -> Optional[str]:
        """Extract competitor analysis from content"""
        analysis_lower = analysis.lower()
        
        competitor_keywords = ['competitor', 'competitive', 'vs', 'versus', 'alternative to']
        
        if any(keyword in analysis_lower for keyword in competitor_keywords):
            # Find relevant section
            lines = analysis.split('\n')
            for line in lines:
                if any(keyword in line.lower() for keyword in competitor_keywords):
                    return line.strip()
        
        return None


# Global instance
enhanced_research_agent = EnhancedResearchAgent()


# === CONVENIENCE FUNCTIONS ===

async def run_enhanced_research_agent(profile: ClientProfile, links: List[str]) -> EnhancedResearchResult:
    """
    Main entry point for enhanced research.
    This function maintains compatibility with the existing research agent pattern.
    """
    return await enhanced_research_agent.run_enhanced_research(profile, links)


async def run_basic_research_only(profile: ClientProfile, links: List[str]) -> str:
    """
    Wrapper to run only basic research (existing functionality)
    """
    return await run_research_agent(profile, links)
