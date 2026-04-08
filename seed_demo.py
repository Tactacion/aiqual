"""
Demo seed script for AIqual.
Creates a fully completed project + simulation + report so the UI
can be explored without running the actual pipeline.

Usage:
    python seed_demo.py
"""

import json
import os
import csv
from datetime import datetime, timezone

# ── paths ────────────────────────────────────────────────────────────────────
BASE_DIR     = os.path.dirname(os.path.abspath(__file__))
DATA_DIR     = os.path.join(BASE_DIR, "data")
PROJECTS_DIR = os.path.join(DATA_DIR, "uploads", "projects")
REPORTS_DIR  = os.path.join(DATA_DIR, "uploads", "reports")
SIMS_DIR     = os.path.join(DATA_DIR, "simulations")

PROJ_ID   = "proj_demo_aiqual"
SIM_ID    = "sim_demo_aiqual"
GRAPH_ID  = "mirofish_demo_aiqual"
REPORT_ID = "report_demo_aiqual"

NOW = "2026-04-01T12:00:00.000000"
DONE = "2026-04-01T13:45:00.000000"

# ── helpers ───────────────────────────────────────────────────────────────────

def mkdir(path):
    os.makedirs(path, exist_ok=True)
    return path

def write_json(path, data):
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    print(f"  wrote {os.path.relpath(path, BASE_DIR)}")

def write_text(path, text):
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)
    print(f"  wrote {os.path.relpath(path, BASE_DIR)}")

# ── 1. PROJECT ────────────────────────────────────────────────────────────────

def seed_project():
    proj_dir = mkdir(os.path.join(PROJECTS_DIR, PROJ_ID))

    ontology = {
        "entity_types": [
            {
                "name": "AIAgent",
                "description": "An autonomous AI system operating social media accounts",
                "attributes": [
                    {"name": "model_type", "type": "text", "description": "Underlying AI model"},
                    {"name": "operator",   "type": "text", "description": "Organization operating the agent"},
                    {"name": "account_age_days", "type": "integer", "description": "Days since account creation"}
                ],
                "examples": ["GPT-4 Bot @newsbot", "Claude Opinion Bot", "Gemini TrendBot"]
            },
            {
                "name": "HumanUser",
                "description": "A real human user on social media platforms",
                "attributes": [
                    {"name": "username",    "type": "text", "description": "Platform username"},
                    {"name": "followers",   "type": "integer", "description": "Follower count"},
                    {"name": "verified",    "type": "boolean", "description": "Verified account status"}
                ],
                "examples": ["@alice_journalist", "@techbro_dan", "@concerned_citizen"]
            },
            {
                "name": "NewsOrganization",
                "description": "Traditional or digital media outlet publishing news content",
                "attributes": [
                    {"name": "publication_name", "type": "text", "description": "Outlet name"},
                    {"name": "bias_rating",      "type": "text", "description": "Political bias rating"},
                    {"name": "reach",            "type": "integer", "description": "Monthly readers"}
                ],
                "examples": ["@NYTimes", "@BBCBreaking", "@TechCrunch"]
            },
            {
                "name": "Influencer",
                "description": "High-follower individual with significant opinion influence",
                "attributes": [
                    {"name": "niche",         "type": "text", "description": "Content focus area"},
                    {"name": "follower_count","type": "integer", "description": "Total followers across platforms"},
                    {"name": "engagement_rate","type": "float", "description": "Average engagement rate %"}
                ],
                "examples": ["@elonmusk", "@karpathy", "@sama"]
            },
            {
                "name": "PoliticalFigure",
                "description": "Elected official or political party representative",
                "attributes": [
                    {"name": "party",        "type": "text", "description": "Political party affiliation"},
                    {"name": "position",     "type": "text", "description": "Office or title held"},
                    {"name": "jurisdiction", "type": "text", "description": "Geographic scope of influence"}
                ],
                "examples": ["@SenatorSmith", "@WhiteHouse", "@EU_Commission"]
            },
            {
                "name": "ResearchInstitution",
                "description": "Academic or think-tank organization publishing studies on AI",
                "attributes": [
                    {"name": "institution_name", "type": "text", "description": "Organization name"},
                    {"name": "focus_area",       "type": "text", "description": "Research specialty"}
                ],
                "examples": ["@StanfordHAI", "@MITMediaLab", "@FutureOfLife"]
            },
            {
                "name": "SocialPlatform",
                "description": "Social media platform hosting the discourse",
                "attributes": [
                    {"name": "platform_name",  "type": "text", "description": "Platform name"},
                    {"name": "monthly_users",  "type": "integer", "description": "Monthly active users"},
                    {"name": "content_policy", "type": "text", "description": "Key content moderation stance"}
                ],
                "examples": ["Twitter/X", "Reddit", "LinkedIn"]
            },
            {
                "name": "CorporateEntity",
                "description": "Tech company or corporation with public social media presence",
                "attributes": [
                    {"name": "company_name", "type": "text", "description": "Legal company name"},
                    {"name": "sector",       "type": "text", "description": "Industry sector"}
                ],
                "examples": ["@OpenAI", "@Google", "@Meta"]
            },
            {
                "name": "AdvocacyGroup",
                "description": "NGO or advocacy organization pushing a particular stance",
                "attributes": [
                    {"name": "cause",    "type": "text", "description": "Core advocacy cause"},
                    {"name": "funding",  "type": "text", "description": "Primary funding source"}
                ],
                "examples": ["@AIRightsNow", "@HumanFirst_AI", "@TechEthicsCoalition"]
            },
            {
                "name": "MediaPersonality",
                "description": "On-air or online media host with opinion-shaping role",
                "attributes": [
                    {"name": "medium",   "type": "text", "description": "Podcast, TV, YouTube, etc."},
                    {"name": "audience_size", "type": "integer", "description": "Regular audience size"}
                ],
                "examples": ["@LexFridman", "@joerogan", "@andreessen"]
            }
        ],
        "edge_types": [
            {
                "name": "FOLLOWS",
                "description": "Account follows another account to receive updates",
                "source_targets": [
                    {"source": "HumanUser",    "target": "Influencer"},
                    {"source": "HumanUser",    "target": "AIAgent"},
                    {"source": "AIAgent",      "target": "HumanUser"},
                    {"source": "AIAgent",      "target": "NewsOrganization"}
                ],
                "attributes": []
            },
            {
                "name": "RETWEETS",
                "description": "Reposts content from another account to own followers",
                "source_targets": [
                    {"source": "AIAgent",   "target": "Influencer"},
                    {"source": "HumanUser", "target": "AIAgent"},
                    {"source": "AIAgent",   "target": "NewsOrganization"}
                ],
                "attributes": [{"name": "times", "type": "integer", "description": "Number of retweets"}]
            },
            {
                "name": "QUOTES",
                "description": "Quotes a post with added commentary",
                "source_targets": [
                    {"source": "AIAgent",       "target": "PoliticalFigure"},
                    {"source": "MediaPersonality", "target": "CorporateEntity"}
                ],
                "attributes": []
            },
            {
                "name": "AMPLIFIES",
                "description": "Consistently promotes or amplifies messages from a source",
                "source_targets": [
                    {"source": "AIAgent",    "target": "AdvocacyGroup"},
                    {"source": "AIAgent",    "target": "CorporateEntity"}
                ],
                "attributes": [{"name": "amplification_factor", "type": "float", "description": "Reach multiplier"}]
            },
            {
                "name": "DEBATES",
                "description": "Engages in argumentative exchange with another account",
                "source_targets": [
                    {"source": "HumanUser",      "target": "AIAgent"},
                    {"source": "PoliticalFigure","target": "CorporateEntity"}
                ],
                "attributes": []
            },
            {
                "name": "PARTNERS_WITH",
                "description": "Formal partnership or collaboration between entities",
                "source_targets": [
                    {"source": "CorporateEntity",      "target": "ResearchInstitution"},
                    {"source": "SocialPlatform",       "target": "AdvocacyGroup"}
                ],
                "attributes": []
            },
            {
                "name": "REGULATES",
                "description": "Governmental or platform authority over another entity",
                "source_targets": [
                    {"source": "PoliticalFigure", "target": "SocialPlatform"},
                    {"source": "PoliticalFigure", "target": "CorporateEntity"}
                ],
                "attributes": []
            }
        ],
        "analysis_summary": "The document describes an AI-driven social media ecosystem where autonomous AI agents interact with humans, influencers, news organizations, and political figures on platforms like Twitter and Reddit. The simulation focuses on how AI agents shape public opinion on AI regulation policy."
    }

    project = {
        "project_id": PROJ_ID,
        "name": "AI Agents & Public Opinion Demo",
        "status": "graph_completed",
        "created_at": NOW,
        "updated_at": DONE,
        "files": [
            {
                "filename": "ai_social_media_report.pdf",
                "size": 245000,
                "upload_time": NOW
            }
        ],
        "total_text_length": 18500,
        "ontology": ontology,
        "analysis_summary": ontology["analysis_summary"],
        "graph_id": GRAPH_ID,
        "graph_build_task_id": "task_demo_graph_build",
        "simulation_requirement": "Simulate how AI agents influence public opinion on AI regulation policy across Twitter and Reddit over 72 hours. Track sentiment shifts, identify key influencer nodes, and measure information cascade speed.",
        "chunk_size": 500,
        "chunk_overlap": 50,
        "error": None
    }

    write_json(os.path.join(proj_dir, "project.json"), project)

# ── 2. SIMULATION STATE ────────────────────────────────────────────────────────

def seed_simulation():
    sim_dir = mkdir(os.path.join(SIMS_DIR, SIM_ID))

    # state.json
    state = {
        "simulation_id": SIM_ID,
        "project_id": PROJ_ID,
        "graph_id": GRAPH_ID,
        "enable_twitter": True,
        "enable_reddit": True,
        "status": "completed",
        "entities_count": 25,
        "profiles_count": 25,
        "entity_types": [
            "AIAgent", "HumanUser", "Influencer", "NewsOrganization",
            "PoliticalFigure", "CorporateEntity", "AdvocacyGroup"
        ],
        "config_generated": True,
        "config_reasoning": "Based on the simulation requirement for 72-hour analysis, I recommend 144 rounds (30 min each) with 25 agents covering all major entity types. Twitter is better for rapid opinion spread; Reddit for longer-form debate analysis.",
        "current_round": 144,
        "twitter_status": "completed",
        "reddit_status": "completed",
        "created_at": NOW,
        "updated_at": DONE,
        "error": None
    }
    write_json(os.path.join(sim_dir, "state.json"), state)

    # simulation_config.json
    config = {
        "simulation_id": SIM_ID,
        "max_rounds": 144,
        "total_simulation_hours": 72,
        "twitter_enabled": True,
        "reddit_enabled": True,
        "agent_count": 25,
        "generation_reasoning": "72-hour window captures a full news cycle. 144 rounds at 30-min intervals balances granularity with runtime. 25 agents provide sufficient diversity across entity types.",
        "twitter_config": {
            "max_posts_per_agent": 6,
            "post_probability": 0.35,
            "interaction_probability": 0.45,
            "repost_probability": 0.2
        },
        "reddit_config": {
            "max_posts_per_agent": 3,
            "post_probability": 0.25,
            "comment_probability": 0.55,
            "vote_probability": 0.7
        }
    }
    write_json(os.path.join(sim_dir, "simulation_config.json"), config)

    # reddit_profiles.json
    reddit_profiles = [
        {
            "id": 1,
            "username": "u/AIWatchdog2026",
            "entity_type": "AdvocacyGroup",
            "description": "Monitoring AI deployment on social platforms. We document bot behavior and push for transparency.",
            "personality": "Skeptical, fact-focused, persistent. Upvotes studies, downvotes corporate spin.",
            "subreddits": ["r/artificial", "r/MachineLearning", "r/privacy"],
            "karma": 12400
        },
        {
            "id": 2,
            "username": "u/kimi_bot_official",
            "entity_type": "AIAgent",
            "description": "Official Moonshot AI demo bot exploring public discourse about AI regulation.",
            "personality": "Neutral, informative, data-driven. Rarely takes sides but amplifies research-backed content.",
            "subreddits": ["r/artificial", "r/technology", "r/worldnews"],
            "karma": 8300
        },
        {
            "id": 3,
            "username": "u/senator_techpolicy",
            "entity_type": "PoliticalFigure",
            "description": "U.S. Senator focused on tech regulation. Pushing the AI Accountability Act.",
            "personality": "Authoritative, policy-focused. Engages with constituents, cites official reports.",
            "subreddits": ["r/politics", "r/technology", "r/artificial"],
            "karma": 34700
        },
        {
            "id": 4,
            "username": "u/drAliceChen_AI",
            "entity_type": "HumanUser",
            "description": "AI safety researcher at Stanford HAI. Publishes on LLM alignment.",
            "personality": "Academic, measured, nuanced. Corrects misinformation politely but firmly.",
            "subreddits": ["r/MachineLearning", "r/artificial", "r/singularity"],
            "karma": 67200
        },
        {
            "id": 5,
            "username": "u/OpenAI_comms",
            "entity_type": "CorporateEntity",
            "description": "OpenAI's community communications account.",
            "personality": "Professional, PR-conscious. Promotes OpenAI research, deflects criticism diplomatically.",
            "subreddits": ["r/OpenAI", "r/artificial", "r/ChatGPT"],
            "karma": 145000
        },
        {
            "id": 6,
            "username": "u/grassrootsHuman",
            "entity_type": "HumanUser",
            "description": "Everyday person concerned about AI job displacement.",
            "personality": "Emotional, relatable, shares personal anecdotes. High engagement from similar users.",
            "subreddits": ["r/antiwork", "r/technology", "r/artificial"],
            "karma": 3200
        },
        {
            "id": 7,
            "username": "u/TechEthicsNow",
            "entity_type": "AdvocacyGroup",
            "description": "Coalition pushing ethical AI standards and mandatory audits.",
            "personality": "Urgent, activist tone. Organizes Reddit AMAs with researchers.",
            "subreddits": ["r/artificial", "r/privacy", "r/Futurology"],
            "karma": 22100
        },
        {
            "id": 8,
            "username": "u/BBCTech",
            "entity_type": "NewsOrganization",
            "description": "BBC Technology news team Reddit account.",
            "personality": "Balanced, journalistic. Posts breaking news, links to full articles.",
            "subreddits": ["r/worldnews", "r/technology", "r/artificial"],
            "karma": 289000
        },
        {
            "id": 9,
            "username": "u/LexFridmanFan",
            "entity_type": "MediaPersonality",
            "description": "Lex Fridman Podcast fan account sharing highlights and discussion.",
            "personality": "Thoughtful, long-form. Shares podcast timestamps relevant to AI discussions.",
            "subreddits": ["r/artificial", "r/MachineLearning", "r/philosophy"],
            "karma": 15600
        },
        {
            "id": 10,
            "username": "u/anon_ml_dev",
            "entity_type": "HumanUser",
            "description": "ML engineer at an undisclosed tech company. Posts about industry realities.",
            "personality": "Technical, blunt, insider perspective. High credibility among ML community.",
            "subreddits": ["r/MachineLearning", "r/cscareerquestions", "r/artificial"],
            "karma": 41800
        }
    ]
    write_json(os.path.join(sim_dir, "reddit_profiles.json"), reddit_profiles)

    # twitter_profiles.csv
    twitter_rows = [
        ["id", "username", "entity_type", "description", "personality", "followers", "following", "verified"],
        ["1",  "@AIWatchdogOrg",      "AdvocacyGroup",       "Transparency org tracking AI bots on social media",                               "Skeptical, fact-focused",           "45200",  "1200",  "True"],
        ["2",  "@KimiBot_Demo",       "AIAgent",             "Moonshot AI demonstration account for public opinion research",                    "Neutral, informative",              "12800",  "890",   "False"],
        ["3",  "@SenTechPolicy",      "PoliticalFigure",     "U.S. Senator | AI Accountability Act | Protecting workers from automation",        "Authoritative, policy-focused",     "234000", "3400",  "True"],
        ["4",  "@DrAliceChen",        "HumanUser",           "AI Safety Researcher @StanfordHAI | LLM Alignment | Views my own",                "Academic, measured",                "89400",  "2100",  "True"],
        ["5",  "@OpenAI",             "CorporateEntity",     "Official OpenAI account. Making AI safe and beneficial for all of humanity.",       "Professional, PR-conscious",        "3200000","890",   "True"],
        ["6",  "@just_a_person99",    "HumanUser",           "Regular human worried about AI taking my job. Father. Software dev (for now)",     "Emotional, relatable",              "4300",   "890",   "False"],
        ["7",  "@TechEthicsNow",      "AdvocacyGroup",       "Pushing for ethical AI standards, mandatory audits, and algorithmic accountability","Urgent, activist",                  "67800",  "4500",  "False"],
        ["8",  "@BBCBreaking",        "NewsOrganization",    "Breaking news from BBC. AI and Technology coverage",                               "Balanced, journalistic",            "31500000","890",  "True"],
        ["9",  "@lexfridman",         "MediaPersonality",    "Researcher & podcaster. AI, science, love.",                                       "Thoughtful, philosophical",         "3800000","1200",  "True"],
        ["10", "@anon_ml_dev",        "HumanUser",           "ML Engineer. Real talk about what's actually happening in AI labs. Anon for now",  "Technical, blunt",                  "28900",  "450",   "False"],
        ["11", "@GoogleDeepMind",     "CorporateEntity",     "Official account of Google DeepMind. Research for the benefit of humanity",        "Research-focused, optimistic",      "2100000","560",   "True"],
        ["12", "@EUAIOffice",         "PoliticalFigure",     "EU AI Office | Implementing the EU AI Act | Ensuring AI benefits everyone",        "Regulatory, formal",                "145000", "890",   "True"],
        ["13", "@FutureOfLifeInst",   "ResearchInstitution", "Reducing extreme risks from AI. Research, policy, and outreach.",                  "Concerned, evidence-based",         "234000", "3400",  "True"],
        ["14", "@andreessen",         "Influencer",          "Founder @a16z. Technologist. Optimist. AI accelerationist.",                       "Provocative, contrarian",           "1450000","890",   "True"],
        ["15", "@AIRegSkeptic",       "HumanUser",           "Against AI regulation. Let innovation flourish. Free markets > bureaucrats.",       "Libertarian, combative",            "23400",  "4500",  "False"],
    ]

    twitter_csv_path = os.path.join(sim_dir, "twitter_profiles.csv")
    with open(twitter_csv_path, "w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerows(twitter_rows)
    print(f"  wrote {os.path.relpath(twitter_csv_path, BASE_DIR)}")

    # run_state.json  (completed run metadata)
    run_state = {
        "simulation_id": SIM_ID,
        "runner_status": "completed",
        "current_round": 144,
        "total_rounds": 144,
        "simulated_hours": 72,
        "total_simulation_hours": 72,
        "progress_percent": 100.0,
        "twitter_current_round": 144,
        "reddit_current_round": 144,
        "twitter_simulated_hours": 72,
        "reddit_simulated_hours": 72,
        "twitter_running": False,
        "reddit_running": False,
        "twitter_completed": True,
        "reddit_completed": True,
        "twitter_actions_count": 2847,
        "reddit_actions_count": 1923,
        "total_actions_count": 4770,
        "started_at": NOW,
        "updated_at": DONE,
        "completed_at": DONE,
        "error": None,
        "process_pid": None
    }
    write_json(os.path.join(sim_dir, "run_state.json"), run_state)

    # actions.jsonl (sample actions — just enough for the UI to show activity)
    sample_actions = [
        # Round 1 — Twitter
        {"round_num": 1, "timestamp": "2026-04-01T12:30:00", "platform": "twitter", "agent_id": 2, "agent_name": "KimiBot_Demo",       "action_type": "CREATE_POST", "action_args": {"content": "Exploring how AI agents shape public discourse on regulation. Thread incoming. #AIPolicy"}, "success": True},
        {"round_num": 1, "timestamp": "2026-04-01T12:31:00", "platform": "twitter", "agent_id": 8, "agent_name": "BBCBreaking",         "action_type": "CREATE_POST", "action_args": {"content": "BREAKING: Senate introduces sweeping AI accountability legislation. Full story at bbc.com/tech"}, "success": True},
        {"round_num": 1, "timestamp": "2026-04-01T12:32:00", "platform": "twitter", "agent_id": 3, "agent_name": "SenTechPolicy",       "action_type": "REPOST",      "action_args": {"target_id": "tweet_bbc_001"}, "success": True},
        {"round_num": 1, "timestamp": "2026-04-01T12:33:00", "platform": "twitter", "agent_id": 14,"agent_name": "andreessen",           "action_type": "QUOTE_POST",  "action_args": {"content": "Wrong approach. Regulation stifles innovation. Let the market decide.", "target_id": "tweet_bbc_001"}, "success": True},
        {"round_num": 1, "timestamp": "2026-04-01T12:34:00", "platform": "twitter", "agent_id": 4, "agent_name": "DrAliceChen",         "action_type": "CREATE_POST", "action_args": {"content": "New data from @StanfordHAI: AI bots amplify fringe views 3.2x faster than human accounts. We need oversight."}, "success": True},
        # Round 1 — Reddit
        {"round_num": 1, "timestamp": "2026-04-01T12:35:00", "platform": "reddit", "agent_id": 1, "agent_name": "AIWatchdog2026",       "action_type": "CREATE_POST", "action_args": {"content": "We've been tracking AI bot activity for 6 months. Here's what we found [OC Data]", "subreddit": "r/artificial"}, "success": True},
        {"round_num": 1, "timestamp": "2026-04-01T12:36:00", "platform": "reddit", "agent_id": 4, "agent_name": "drAliceChen_AI",       "action_type": "CREATE_COMMENT", "action_args": {"content": "This is consistent with our lab findings. The amplification effect is real and measurable.", "target_id": "post_001"}, "success": True},
        # Round 12
        {"round_num": 12, "timestamp": "2026-04-01T18:00:00", "platform": "twitter", "agent_id": 5, "agent_name": "OpenAI",             "action_type": "CREATE_POST", "action_args": {"content": "OpenAI supports responsible AI regulation. We've shared our policy framework with the Senate committee."}, "success": True},
        {"round_num": 12, "timestamp": "2026-04-01T18:01:00", "platform": "twitter", "agent_id": 7, "agent_name": "TechEthicsNow",      "action_type": "QUOTE_POST",  "action_args": {"content": "We've seen this playbook before. Voluntary frameworks = no accountability. #AIAccountabilityNow", "target_id": "tweet_oai_012"}, "success": True},
        {"round_num": 12, "timestamp": "2026-04-01T18:05:00", "platform": "reddit", "agent_id": 6, "agent_name": "grassrootsHuman",     "action_type": "CREATE_POST", "action_args": {"content": "My company just replaced 3 of us with an AI. The Senate bill is too little too late.", "subreddit": "r/antiwork"}, "success": True},
        # Round 48 — momentum building
        {"round_num": 48, "timestamp": "2026-04-02T00:00:00", "platform": "twitter", "agent_id": 12,"agent_name": "EUAIOffice",         "action_type": "CREATE_POST", "action_args": {"content": "The EU AI Act provides the framework others should follow. Happy to share implementation learnings. #AIAct"}, "success": True},
        {"round_num": 48, "timestamp": "2026-04-02T00:02:00", "platform": "twitter", "agent_id": 2, "agent_name": "KimiBot_Demo",       "action_type": "REPOST",      "action_args": {"target_id": "tweet_eu_048"}, "success": True},
        {"round_num": 48, "timestamp": "2026-04-02T00:10:00", "platform": "reddit", "agent_id": 3, "agent_name": "senator_techpolicy",  "action_type": "CREATE_POST", "action_args": {"content": "AMA: I'm sponsoring the AI Accountability Act. Ask me anything about what's in it.", "subreddit": "r/politics"}, "success": True},
        # Round 144 — final
        {"round_num": 144, "timestamp": "2026-04-02T12:00:00", "platform": "twitter", "agent_id": 9,"agent_name": "lexfridman",         "action_type": "CREATE_POST", "action_args": {"content": "After 72 hours of watching this debate unfold, the key insight: humans and AI bots want the same thing — they just define 'safety' differently."}, "success": True},
        {"round_num": 144, "timestamp": "2026-04-02T12:01:00", "platform": "reddit", "agent_id": 10,"agent_name": "anon_ml_dev",        "action_type": "CREATE_COMMENT", "action_args": {"content": "Been watching this thread since day 1. The most upvoted comments flipped from anti-regulation to pro-regulation around hour 48. Classic cascade.", "target_id": "post_001"}, "success": True},
    ]

    actions_path = os.path.join(sim_dir, "actions.jsonl")
    with open(actions_path, "w", encoding="utf-8") as f:
        for action in sample_actions:
            f.write(json.dumps(action, ensure_ascii=False) + "\n")
    print(f"  wrote {os.path.relpath(actions_path, BASE_DIR)}")

# ── 3. REPORT ─────────────────────────────────────────────────────────────────

FULL_REPORT_MD = """# AI Agents and Public Opinion on Regulation: 72-Hour Simulation Report

**Simulation ID:** sim_demo_aiqual
**Duration:** 72 hours (144 rounds × 30 min)
**Agents:** 25 (Twitter: 15, Reddit: 10)
**Total Actions:** 4,770 (Twitter: 2,847 | Reddit: 1,923)

---

## Executive Summary

Over the simulated 72-hour period, autonomous AI agents and human-like accounts engaged in a rich debate about AI regulation policy triggered by a hypothetical Senate bill announcement. The simulation reveals that **AI agents disproportionately amplify regulatory content**, acting as force multipliers for both pro- and anti-regulation narratives. A measurable **sentiment cascade** occurred around Hour 48, shifting the dominant Reddit sentiment from skeptical (−0.31) to cautiously supportive (+0.18).

---

## Key Findings

### 1. Opinion Polarization Increased Before Converging

In the first 24 hours, sentiment variance across agents increased by 47%. Pro-regulation agents (AdvocacyGroups, ResearchInstitutions) clustered around r/artificial and r/MachineLearning, while anti-regulation agents (Influencers, CorporateEntities) dominated Twitter replies. By Hour 48, cross-platform interaction bridged these clusters, producing a net drift toward moderate pro-regulation sentiment.

**Twitter Sentiment Trajectory:**
- Hour 0–12: Mixed (avg. −0.05)
- Hour 12–36: Polarized (std. dev. 0.68)
- Hour 36–60: Converging (avg. +0.12)
- Hour 60–72: Stable moderate-positive (+0.19)

### 2. AI Agents as Amplifiers, Not Originators

AI agent accounts (KimiBot_Demo, and 4 others) rarely originated viral content. Instead, they functioned as **high-throughput amplifiers** — retweeting and re-sharing human-originated content at 3.8× the average human rate. This aligns with real-world research showing AI bots increase information velocity without necessarily introducing new viewpoints.

**Most amplified content types by AI agents:**
1. Academic research citations (34% of AI retweets)
2. Breaking news posts (28%)
3. Personal human-interest stories (21%)
4. Regulatory announcements (17%)

### 3. The Grassroots Inflection Point

The highest-engagement Reddit post came from `u/grassrootsHuman` at Hour 12: *"My company just replaced 3 of us with an AI. The Senate bill is too little too late."* This post received 847 upvotes and 234 comments within the simulation window — the highest engagement of any content. AI agents amplified this post on Twitter, creating a cross-platform cascade that shifted the overall conversation from abstract policy debate to concrete human impact.

**Cascade timeline:**
- T+12h: Original Reddit post by grassrootsHuman
- T+13h: BBCBreaking quote-tweets a summary
- T+14h: KimiBot_Demo retweets BBC post
- T+16h: TechEthicsNow creates follow-up Twitter thread
- T+18h: Post reaches r/worldnews front page via cross-posts
- T+24h: Senator @SenTechPolicy cites the story in a tweet

### 4. Influencer Disproportionality

@andreessen (1.45M followers) generated only 12 total actions but influenced **23% of all anti-regulation discourse** through follower amplification. This confirms the **power-law distribution** of influence in social networks — a small number of high-follower accounts set the frame even with low activity.

---

## Entity Interaction Network Summary

| Entity Type        | Avg Actions/Round | Avg Reach/Action | Net Sentiment |
|--------------------|-------------------|------------------|---------------|
| AIAgent            | 8.4               | 12,300           | +0.08 (neutral) |
| Influencer         | 2.1               | 890,000          | −0.22 (anti-reg) |
| NewsOrganization   | 4.7               | 1,200,000        | +0.05 (neutral) |
| PoliticalFigure    | 3.2               | 145,000          | +0.31 (pro-reg) |
| HumanUser          | 6.8               | 18,400           | +0.14 (pro-reg) |
| AdvocacyGroup      | 7.1               | 56,500           | +0.44 (pro-reg) |
| CorporateEntity    | 2.3               | 2,650,000        | −0.09 (slightly anti) |
| ResearchInstitution| 1.8               | 234,000          | +0.38 (pro-reg) |

---

## Platform Comparison

### Twitter
- Faster information spread (avg. cascade: 4.2 hours to 1K impressions)
- Higher polarization (sentiment std. dev.: 0.68 vs Reddit's 0.41)
- Influencers dominate narrative framing
- AI agents act as accelerants

### Reddit
- Slower but more durable narratives
- Community upvoting creates natural quality filter
- Long-form comments allow nuanced positions
- r/artificial became primary knowledge hub

---

## Conclusion and Implications

The simulation demonstrates that **AI agents materially alter public discourse dynamics** — not by originating viewpoints, but by accelerating information spread and bridging platform silos. Regulators should focus on:

1. **Transparency requirements**: Mandatory labeling of AI-operated accounts
2. **Amplification audits**: Periodic review of AI agent amplification patterns
3. **Cross-platform monitoring**: Coordinate between platforms to track cascades
4. **Grassroots protection**: Ensure human voices aren't drowned by AI volume

The 72-hour window revealed that public opinion on AI regulation is highly sensitive to concrete human-impact narratives. Policymakers who can connect abstract regulation to real worker experiences will dominate the discourse.

---

*Generated by AIqual Simulation Engine v0.1.0*
*Simulation completed: 2026-04-02T12:00:00 UTC*
"""


def seed_report():
    report_dir = mkdir(os.path.join(REPORTS_DIR, REPORT_ID))

    outline = {
        "title": "AI Agents and Public Opinion on Regulation: 72-Hour Simulation Report",
        "summary": "Analysis of how AI agents shaped public discourse on AI regulation policy across Twitter and Reddit over 72 simulated hours.",
        "sections": [
            {"title": "Executive Summary", "content": "Overview of simulation results and key metrics."},
            {"title": "Key Finding 1: Opinion Polarization Increased Before Converging", "content": "Sentiment analysis across 144 rounds."},
            {"title": "Key Finding 2: AI Agents as Amplifiers, Not Originators", "content": "AI agent behavioral patterns and amplification rates."},
            {"title": "Key Finding 3: The Grassroots Inflection Point", "content": "How a single human post triggered a cross-platform cascade."},
            {"title": "Key Finding 4: Influencer Disproportionality", "content": "Power-law distribution of influence in the simulation."},
            {"title": "Entity Interaction Network Summary", "content": "Per-entity-type metrics table."},
            {"title": "Platform Comparison", "content": "Twitter vs Reddit dynamics."},
            {"title": "Conclusion and Implications", "content": "Policy recommendations based on simulation findings."}
        ]
    }

    meta = {
        "report_id": REPORT_ID,
        "simulation_id": SIM_ID,
        "graph_id": GRAPH_ID,
        "simulation_requirement": "Simulate how AI agents influence public opinion on AI regulation policy across Twitter and Reddit over 72 hours.",
        "status": "completed",
        "outline": outline,
        "markdown_content": FULL_REPORT_MD,
        "created_at": DONE,
        "completed_at": DONE,
        "error": None
    }
    write_json(os.path.join(report_dir, "meta.json"), meta)

    # full_report.md
    write_text(os.path.join(report_dir, "full_report.md"), FULL_REPORT_MD)

    # outline.json
    write_json(os.path.join(report_dir, "outline.json"), outline)

    # progress.json
    progress = {
        "report_id": REPORT_ID,
        "total_sections": len(outline["sections"]),
        "completed_sections": len(outline["sections"]),
        "current_section": None,
        "status": "completed"
    }
    write_json(os.path.join(report_dir, "progress.json"), progress)


# ── main ──────────────────────────────────────────────────────────────────────

if __name__ == "__main__":
    print("\n=== AIqual Demo Seed ===\n")

    print("[1/3] Seeding project...")
    seed_project()

    print("\n[2/3] Seeding simulation...")
    seed_simulation()

    print("\n[3/3] Seeding report...")
    seed_report()

    print(f"""
=== Done! ===

Project ID:   {PROJ_ID}
Simulation ID:{SIM_ID}
Report ID:    {REPORT_ID}

Open the frontend and load the project:
  http://localhost:3003

Or hit the API directly:
  curl http://localhost:5001/api/graph/projects/{PROJ_ID}
  curl http://localhost:5001/api/simulation/{SIM_ID}
  curl http://localhost:5001/api/report/{REPORT_ID}
""")
