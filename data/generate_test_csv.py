"""Generate a 50-row synthetic survey CSV for testing."""
import csv
import random

AGES = ["18-24", "25-34", "35-44", "45-54", "55-64", "65+"]
GENDERS = ["Male", "Female", "Non-binary"]
INCOMES = ["<$25k", "$25k-$50k", "$50k-$75k", "$75k-$100k", "$100k+"]
EDUCATIONS = ["High School", "Some College", "Bachelor's", "Master's", "PhD"]
REGIONS = ["Urban", "Suburban", "Rural"]

TOPICS = {
    "climate": [
        "I'm very concerned about climate change and think we need aggressive action now.",
        "Climate change is real but the economic costs of fixing it are too high.",
        "We should focus on practical solutions like nuclear energy.",
        "I recycle and try to reduce my footprint but I'm not sure individual action matters.",
        "Government regulations are the only way to address this at scale.",
        "I think technology will solve this problem without major lifestyle changes.",
        "My community is already seeing the effects of extreme weather.",
        "I worry about the world my children will inherit.",
    ],
    "technology": [
        "AI is exciting but I worry about job displacement.",
        "I love new technology and adopt it as soon as possible.",
        "Social media has been terrible for society, especially for young people.",
        "Technology should serve people, not the other way around.",
        "I'm concerned about data privacy with all these new apps.",
        "Remote work technology has been a game changer for my quality of life.",
        "I think we need stronger regulation of big tech companies.",
        "AI tools help me be more productive at work every day.",
    ],
    "healthcare": [
        "Healthcare should be a right, not a privilege.",
        "I've had good experiences with my insurance but I know others haven't.",
        "Mental health services need to be more accessible.",
        "Preventive care is underfunded compared to treatment.",
        "I can't afford my prescriptions even with insurance.",
        "Telemedicine has been great for routine appointments.",
        "The healthcare system is too complex and bureaucratic.",
        "I think market competition would lower healthcare costs.",
    ],
}

def generate():
    rows = []
    for i in range(50):
        age = random.choice(AGES)
        gender = random.choice(GENDERS)
        income = random.choice(INCOMES)
        education = random.choice(EDUCATIONS)
        region = random.choice(REGIONS)
        topic = random.choice(list(TOPICS.keys()))
        response = random.choice(TOPICS[topic])

        # Add some variance to responses
        satisfaction = random.randint(1, 10)

        rows.append({
            "respondent_id": i + 1,
            "age_group": age,
            "gender": gender,
            "income": income,
            "education": education,
            "region": region,
            "topic_interest": topic,
            "satisfaction_score": satisfaction,
            "open_response": response,
        })

    with open("data/test_survey.csv", "w", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=rows[0].keys())
        writer.writeheader()
        writer.writerows(rows)

    print(f"Generated {len(rows)} rows -> data/test_survey.csv")

if __name__ == "__main__":
    generate()
