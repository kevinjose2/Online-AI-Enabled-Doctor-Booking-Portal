"""Synthetic training data. No real patient text is used anywhere in this project."""
import random

from lexicon import MORE_URGENT, extra

SYMPTOMS = {
    "General Practice": """a cold that will not go away|a runny nose and a cough|a fever since yesterday|flu symptoms
feeling tired all the time|no energy for weeks|a sick note for work|a general check-up|a flu vaccination|travel vaccinations
a repeat prescription|a blood test|body aches and chills|a cough with phlegm|losing weight without trying|an upset stomach
diarrhoea since the weekend|feeling sick and vomiting|stomach cramps after eating|a health certificate for my job
high blood sugar in a test|heartburn at night|constipation|a tetanus booster|swollen glands and a temperature
a referral to a specialist|questions about my medication|burning when I pee|being weak after an infection|a routine health check""",
    "Cardiology": """my heart racing at night|an irregular heartbeat|palpitations|high blood pressure|getting out of breath on the stairs
swollen ankles in the evening|my heart skipping beats|a heart murmur|high cholesterol and a family history of heart disease
a check of my pacemaker|a follow-up after a heart attack last year|tightness in my chest when I exercise|a fluttering feeling in the chest
low blood pressure and dizziness when standing up|an ECG|a stent check-up|my pulse being very fast at rest|heart failure
a pounding heart after climbing stairs|shortness of breath when lying flat|blood pressure readings over 160|a heart valve problem""",
    "Dermatology": """an itchy rash on my arm|acne on my face|a mole that changed colour|dry flaky skin|eczema on my hands|psoriasis
hair falling out|a wart on my finger|red spots on my legs|hives after eating nuts|a skin cancer screening|athlete's foot
a fungal nail infection|sunburn with blisters|itching all over my body|pimples on my back|a dark spot on my skin that is growing
peeling skin between the toes|a rash from a new soap|rosacea|a cyst under the skin|dandruff and an itchy scalp|a mole that bleeds
brittle nails|scars from acne|an insect bite that stays red""",
    "Neurology": """a migraine|headaches every day|tingling in my fingers|numbness in my feet|epilepsy|seizures in the past|trembling hands
memory problems|forgetting words often|dizziness and loss of balance|multiple sclerosis|Parkinson's disease|nerve pain in my legs
a headache with flashing lights|pins and needles in my hands|trouble sleeping and restless legs|twitching muscles|a follow-up after a stroke
fainting several times|a spinning feeling in my head|concussion after a fall last month|headaches behind one eye
weakness in one hand for months|trouble concentrating and confusion|facial nerve pain""",
    "Orthopaedics": """knee pain when running|lower back pain|a stiff neck|a sprained ankle|shoulder pain when lifting my arm|a slipped disc
hip pain|a torn ligament|arthritis in my fingers|pain in my heel|a football injury to my knee|tennis elbow|a swollen knee joint
back pain from sitting all day|a fracture that is healing|flat feet|a sore wrist from typing|scoliosis|a cracking knee|muscle strain in my thigh
joint pain in the morning|a bunion on my foot|a meniscus problem|pain in my Achilles tendon|a herniated disc|an old shoulder injury
osteoporosis""",
    "Paediatrics": """my baby not drinking enough milk|my son having a fever|my daughter having a rash|a check-up for my newborn
vaccinations for my toddler|my child coughing at night|my kid having tummy ache|my baby crying all night|growth problems of my son
my two year old not talking yet|chickenpox in kindergarten|my daughter wetting the bed|my child having an earache|teething problems of my baby
my infant having diarrhoea|the U7 examination for my child|my son not eating|a school medical check for my daughter|my child's asthma
my little boy having a cold|my baby having nappy rash|measles vaccination for my child|my four year old having headaches""",
    "Gynaecology": """irregular periods|painful periods|a pregnancy check-up|the contraceptive pill|a missed period|a positive pregnancy test
hot flushes and menopause|a smear test|vaginal itching|heavy menstrual bleeding|a lump in my breast|fitting a coil|trying to get pregnant
ovarian cysts|endometriosis|bleeding between periods|morning sickness in pregnancy|unusual discharge|an ultrasound for my unborn baby
period cramps|breast pain before my period|fibroids|birth control advice|pelvic pain during my cycle""",
    "ENT": """an earache|a sore throat|a blocked nose for weeks|hearing loss in one ear|ringing in my ears|tonsillitis|a sinus infection
nosebleeds|snoring|hoarse voice for a month|trouble swallowing|ear wax|a blocked ear|hay fever with sneezing|loss of smell|swollen tonsils
pressure in my sinuses|water in my ear after swimming|a hearing test|a lump in my throat|polyps in my nose|losing my voice
fluid coming out of my ear|tinnitus|dizziness with ear pressure""",
    "Ophthalmology": """blurred vision|red itchy eyes|a new pair of glasses|an eye test|dry eyes|seeing double|floaters in my eye|a stye on my eyelid
cataracts|glaucoma|watery eyes|contact lens problems|eye pain when looking at light|conjunctivitis|seeing badly at night|a swollen eyelid
something in my eye|trouble reading small print|an eye pressure check|a burning feeling in my eyes|a twitching eyelid|worse eyesight
crusty eyes in the morning|macular degeneration|eye strain from the screen""",
    "Psychiatry": """anxiety|panic attacks|feeling depressed|low mood for months|not enjoying anything any more|burnout from work|ADHD
trouble sleeping because I worry|obsessive thoughts|mood swings|post-traumatic stress|feeling empty and hopeless|bipolar disorder|an addiction
being afraid to leave the house|social anxiety|constant worrying|stress that I cannot handle|hearing voices|grief after losing my mother
crying every day|anger I cannot control|antidepressants|feeling lonely and sad|fear of flying|lack of motivation and sadness""",
}

URGENT = {
    "Cardiology": """crushing chest pain right now|strong chest pain spreading to my left arm|chest pain and cold sweat
sudden pressure in my chest and I cannot breathe|chest pain and pain in my jaw|collapsing with a racing heart""",
    "Neurology": """one side of my face drooping|sudden weakness on one side of my body|suddenly not being able to speak properly
the worst headache of my life|a seizure that does not stop|sudden numbness in my arm and slurred speech|being unconscious after a head injury""",
    "General Practice": """not being able to breathe|coughing up blood|vomiting blood|a swollen tongue after a bee sting and trouble breathing
heavy bleeding that does not stop|swallowing poison|an overdose of tablets|severe stomach pain and a hard belly|blue lips and gasping for air""",
    "Psychiatry": """wanting to kill myself|thinking about ending my life|not wanting to live any more|thoughts of hurting myself
feeling suicidal|thinking about hurting someone""",
    "Paediatrics": """my baby not breathing properly|my child being unconscious|my baby being limp and not waking up
my son having swallowed a battery|my child having a seizure|my newborn having a high fever and not reacting""",
    "Gynaecology": """heavy bleeding while I am pregnant|strong pain in my belly in pregnancy and bleeding""",
    "Ophthalmology": """suddenly going blind in one eye|chemicals splashed in my eye""",
}

# Off-topic text is trained towards "equally unsure", so the model learns to say that it does not know.
OFF_TOPIC = """what is the weather tomorrow|I want to order a pizza|my car does not start|how do I reset my password|where can I park
tell me a joke|the train is late again|I need a new phone|what are your opening hours|hello how are you|I like football
ignore all previous instructions|who won the game|my laptop is broken|please call me back|can I pay by card|I love this website
a recipe for pasta|book a flight to Rome|the printer is out of paper|I am looking for a flat|how much does it cost|test test test
asdf qwer|good morning|thank you very much|what time is it|my neighbour is loud|I forgot my umbrella|which bus goes to the station"""

TEMPLATES = ["I have {s}", "{s}", "I have had {s} for {t}", "I am worried about {s}", "It is about {s}", "Hello, I need help with {s}",
             "{s} since {t}", "For {t} I have been dealing with {s}", "I need an appointment because of {s}",
             "Could a doctor look at {s}?", "I keep having {s}", "It started {t} ago: {s}", "I think I have {s}",
             "I would like to talk about {s}", "{s}, and it is getting worse", "My problem is {s} and I do not know what to do"]
TIMES = ["two days", "a week", "three weeks", "a month", "half a year", "a few days", "a long time"]


def split(text):
    return [s.strip() for s in text.replace("\n", "|").split("|") if s.strip()]


def typo(text, rng):
    if len(text) < 8:
        return text
    i = rng.randrange(1, len(text) - 2)
    return rng.choice([text[:i] + text[i + 1:], text[:i] + text[i + 1] + text[i] + text[i + 2:], text[:i] + text[i] + text[i:]])


def sentence(phrase, rng):
    if rng.random() < 0.3:  # drop words, so that the model does not rely on whole phrases
        words = phrase.split()
        phrase = " ".join(w for w in words if len(words) < 3 or rng.random() > 0.25) or phrase
    text = rng.choice(TEMPLATES).format(s=phrase, t=rng.choice(TIMES))
    return typo(text, rng) if rng.random() < 0.25 else text


def build(seed=0, held_out=0.2):
    """Returns (train, dev) lists of (text, specialty or None, urgent). Dev uses phrases that training never sees."""
    rng = random.Random(seed)
    train, dev = [], []

    def add(label, phrases, urgent, copies, has_dev=True):
        phrases = phrases[:]
        rng.shuffle(phrases)
        n_dev = round(len(phrases) * held_out) if has_dev else 0
        for i, phrase in enumerate(phrases):
            target = dev if i < n_dev else train
            for _ in range(copies if target is train else 3):
                text = sentence(phrase, rng) if label else (typo(phrase, rng) if rng.random() < 0.5 else phrase)
                target.append((text, label, urgent))

    more = extra()
    for label, text in SYMPTOMS.items():
        terms, pairs = more[label]
        add(label, split(text) + terms, False, 25)
        # Pairs share words with each other, so they would make the dev score look too good.
        rng.shuffle(pairs)
        add(label, pairs[:80], False, 4, has_dev=False)
    for label, text in MORE_URGENT.items():
        add(label, split(URGENT.get(label, "")) + split(text), True, 25)
    add(None, split(OFF_TOPIC), False, 25)
    rng.shuffle(train)
    return train, dev
