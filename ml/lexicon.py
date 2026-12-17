"""More training phrases: complaints combined with body parts, plus names of conditions and treatments."""

# specialty -> (complaints, body parts). Every pair becomes one phrase: "pain in my knee".
PAIRS = {
    "Orthopaedics": ("pain in my|a swollen|stiffness in my|an injured|a broken|a sore|cramp in my|not being able to bend my",
                     "knee|hip|shoulder|elbow|ankle|wrist|back|spine|neck|finger|foot|leg|toe|heel|thigh|calf|arm|collarbone|thumb|joints|tendon|tailbone"),
    "Dermatology": ("a rash on my|itching on my|dry patches on my|spots on my|blisters on my|a strange mark on my|burning skin on my",
                    "skin|face|arms|legs|hands|scalp|chest|belly|feet|cheeks|neck|shoulders|forehead|lips|elbows"),
    "Ophthalmology": ("pain in my|redness in my|itching in my|something wrong with my|pressure behind my|discharge from my|swelling around my",
                      "eye|eyes|left eye|right eye|eyelid|eyelids|eyesight|pupil|cornea|retina"),
    "ENT": ("pain in my|an infection in my|something stuck in my|swelling in my|pressure in my|a problem with my",
            "ear|ears|throat|nose|sinuses|tonsils|nostril|eardrum|voice|hearing|left ear|right ear"),
    "Cardiology": ("a problem with my|discomfort in my|an examination of my|worries about my|medication for my",
                   "heart|heartbeat|heart rhythm|blood pressure|pulse|arteries|circulation|heart valve|cholesterol|heart rate"),
    "Neurology": ("numbness in my|tingling in my|shaking of my|loss of feeling in my|twitching in my",
                  "hand|hands|face|fingers|legs|arm|feet|head|toes|left side|muscles"),
    "Gynaecology": ("pain in my|a check of my|bleeding from my|a cyst on my|an infection of my|problems with my",
                    "ovaries|womb|breasts|vagina|uterus|cervix|period|pregnancy|menstruation|monthly cycle"),
    "Paediatrics": ("a fever of my|a cough of my|a rash of my|an ear infection of my|stomach ache of my|a check-up for my|vaccination of my|sleep problems of my|the weight of my|worries about my",
                    "baby|son|daughter|child|toddler|newborn|infant|little boy|little girl|children|kids|two year old|six year old|grandson"),
    "Psychiatry": ("problems with|suffering from|help with|therapy for|medication for",
                   "depression|anxiety|panic|stress|burnout|sadness|fear|anger|grief|trauma|loneliness|addiction|alcohol|gambling|nightmares|compulsions|phobia|worrying|moods|self-esteem|hopelessness|an eating disorder"),
    "General Practice": ("advice about|a check for|treatment for|symptoms of|questions about",
                         "a cold|the flu|fever|fatigue|a cough|nausea|vomiting|diarrhoea|stomach pain|an infection|diabetes|vaccinations|weakness|tiredness|a virus|a urine infection|digestion|weight loss|blood sugar|thyroid values|vitamin levels|food poisoning|asthma|allergies|a medical certificate|my prescription"),
}

TERMS = {
    "General Practice": "bronchitis|gastritis|bladder infection|kidney infection|iron deficiency|anaemia|vitamin D deficiency|shivering and sweating|chesty cough|loss of appetite|bloated belly|thirst all the time|covid test|booster shot|lab results|annual health check|medical certificate|sick leave|renewing my medicine|bad cold and fever|feeling unwell|feeling weak and ill|abdominal pain|gout|tick bite|minor wound|stitches removed|insurance form for the doctor|quitting smoking|travel health advice|malaria tablets|glandular fever|reflux|bloating and gas|sweating at night",
    "Cardiology": "arrhythmia|atrial fibrillation|angina|coronary heart disease|bypass operation|hypertension|tachycardia|extra heartbeats|thrombosis|beta blockers|blood thinners|echocardiogram|long-term ECG|stress test for the heart|clogged arteries|heart muscle inflammation|water in the legs|breathless after little effort|racing pulse|cardiac rehabilitation|dizzy with a slow heartbeat|varicose veins and swollen legs|heart disease in my family|tight chest during sport",
    "Dermatology": "dermatitis|impetigo|shingles|skin allergy|birthmark|birthmark check|freckles changing shape|warts|verruca|cold sores|ringworm|scabies|hair loss|bald patches|ingrown toenail|nail fungus|skin infection|oily skin|blackheads|stretch marks|sun damage|skin tag|boil|abscess on the skin|excessive sweating under my arms|itchy red bumps|cracked heels|pigment spots|melanoma|neurodermatitis|allergy patch test|tattoo reaction|chapped skin|scaly patches",
    "Neurology": "cluster headache|tension headache|aura before migraine|carpal tunnel syndrome|nerve damage|neuropathy|dementia|Alzheimer's disease|stroke years ago|narcolepsy|restless legs syndrome|tremor|vertigo|unsteady walking|losing consciousness|epileptic fits|muscle weakness|paralysed muscles|pinched nerve|trigeminal neuralgia|brain scan|brain tumour|meningitis in the past|forgetfulness|losing track of words|throbbing headache with nausea|sensitivity to light and noise|poor coordination|blackouts|falling asleep suddenly|limbs going numb",
    "Orthopaedics": "osteoarthritis|rheumatism|ligament tear|cartilage damage|dislocated shoulder|frozen shoulder|bursitis|tendonitis|sciatica|lumbago|bone fracture|plaster cast|hip replacement|knee replacement|sports injury|pulled muscle|sprain|whiplash|posture problems|shoe insoles|rotator cuff|heel spur|hammer toe|twisted knee|bad back|aching joints|physiotherapy|curved spine|limping|fell on my arm|bruised ribs|stiff joints|lifting heavy boxes hurt my back",
    "Paediatrics": "croup|colic|cradle cap|nappy rash|teething|baby vaccination|child development check|bed wetting|slow growth|kindergarten illness|hand foot and mouth disease|scarlet fever in school|breastfeeding problems|baby food intolerance|learning to walk late|speech delay in a toddler|preschool examination|baby with a cold|feverish infant|child with diarrhoea|teenager growing too fast|child not gaining weight|head lice from school|baby vomiting milk|crying infant|hyperactive child|mumps|first tooth",
    "Gynaecology": "pregnancy|pregnancy test|antenatal appointment|miscarriage|fertility treatment|polycystic ovaries|PCOS|yeast infection|thrush|pap test|cervical screening|mammogram|breast check|breast lump|menopause|contraception|IVF|emergency contraception|contraceptive implant|hormonal coil|no period for months|very heavy periods|premenstrual syndrome|bleeding after menopause|vaginal dryness|prenatal scan|due date|expecting a baby|infertility|painful sex|birth preparation",
    "ENT": "ear infection|middle ear infection|sinusitis|laryngitis|hay fever|pollen allergy|deaf in one ear|hearing aid|burst eardrum|sleep apnoea|snoring loudly|stuffed nose|runny nose for months|post nasal drip|crooked nose|deviated septum|strep throat|scratchy throat|pain when swallowing|buzzing noise in the ear|muffled hearing|hoarseness|vocal cords|bad smell in my nose|taste and smell gone|nosebleed|clogged ears|facial pressure from sinuses|swollen throat glands|adenoids",
    "Ophthalmology": "short-sighted|long-sighted|astigmatism|reading glasses|prescription for glasses|contact lenses|laser eye surgery|pink eye|eye infection|squint|lazy eye|retinal detachment|flashes of light in my vision|poor vision|blurry sight|halos around lights|colour blindness|night blindness|gritty eyes|tired eyes|cataract surgery|eye drops|vision test for the driving licence|blind spot|foggy vision|cannot see far away|cannot read small letters|sore eyes from the computer|lump on my eyelid|sensitive eyes|optician sent me",
    "Psychiatry": "depression|generalised anxiety|panic disorder|OCD|PTSD|schizophrenia|borderline|insomnia from stress|eating disorder|bulimia|anorexia|alcoholism|drug addiction|postnatal depression|paranoia|low self-esteem|emotional exhaustion|nervous breakdown|psychotherapy|mental health|overwhelmed by life|feeling worthless|no motivation|always sad|constantly tense and nervous|irritable and angry|afraid of people|afraid of crowds|intrusive thoughts|compulsive cleaning|feeling numb inside|attention problems since childhood|traumatic memories|work stress|withdrawal",
}


def extra():
    """Returns {specialty: [phrases]}. Single conditions are repeated so that the many pairs do not drown them."""
    result = {}
    for name, (complaints, parts) in PAIRS.items():
        pairs = [f"{c} {p}" for c in complaints.split("|") for p in parts.split("|")]
        result[name] = (TERMS[name].split("|"), pairs)
    return result


# Warning signs from general first-aid knowledge: stroke, heart attack, breathing, bleeding, poisoning, self-harm.
MORE_URGENT = {
    "Cardiology": "heart attack symptoms|severe chest pain|pain in the chest going into my shoulder and jaw|sudden tight chest with sweating and nausea|heart racing and about to pass out|strong pressure on the chest and fear of dying|chest pain at rest that does not go away",
    "Neurology": "signs of a stroke|half of my face is paralysed|sudden confusion and slurred speech|cannot move my arm suddenly|sudden extremely strong headache|fit lasting more than five minutes|sudden loss of vision and dizziness|stiff neck with high fever and confusion|knocked out after a fall on the head|sudden paralysis of my leg",
    "General Practice": "severe allergic reaction|anaphylactic shock|struggling to breathe|choking on food|short of breath and turning blue|losing a lot of blood|deep cut that is bleeding badly|blood in my vomit|black stool and fainting|took too many pills|drank bleach|carbon monoxide poisoning|unconscious person|my husband is not responding|someone collapsed and is not breathing|severe burns on my body|electric shock from a socket|very high fever and confusion|throat closing up|unbearable stomach pain|snake bite|stabbed with a knife|bad car accident",
    "Psychiatry": "suicidal thoughts|planning suicide|better off dead|wish I was dead|cutting myself|cannot go on living|want to end it all|voices telling me to hurt people|afraid I will harm myself|want to die",
    "Paediatrics": "my baby turning blue|my child cannot breathe|my toddler drank detergent|my baby will not wake up|my child fell from a window|my child is having convulsions|my infant is struggling for air|my son ate poisonous berries|my daughter is unconscious|my baby stopped breathing",
    "Gynaecology": "pregnant with severe belly pain|waters broke too early|pregnant and the baby stopped moving|soaking a pad every hour|fainting and bleeding in early pregnancy|seizure during pregnancy",
    "Ophthalmology": "sudden loss of sight|acid in my eyes|something sharp stuck in my eyeball|curtain over my vision suddenly|cannot see anything since this morning",
    "ENT": "cannot swallow my own saliva and struggle to breathe|nosebleed that will not stop for an hour",
    "Orthopaedics": "bone sticking out of my leg|cannot feel my legs after a fall|cannot move after a car accident|back pain and losing control of my bladder",
}
