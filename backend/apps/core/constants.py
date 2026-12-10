LEVELS = ["Beginner", "Intermediate", "Advanced"]
LEVEL_CHOICES = [(l, l) for l in LEVELS]

EXERCISE_TYPES = [
    ("complete_code", "Complete the Code"),
    ("predict_output", "Predict Output"),
    ("write_code", "Write Your Own Code"),
    ("spot_error", "Spot the Error"),
    ("explain_code", "Explain the Code"),
    ("identify_error", "Identify Error"),
    ("mcq", "Multiple Choice Question"),
    ("true_false", "True or False"),
    ("match", "Match the Following"),
]
TYPE_LABELS = dict(EXERCISE_TYPES)
CODE_TYPES = {"complete_code", "write_code", "spot_error"}
