---
name: "Generate Script"
description: "Generate an engaging video script from certification lesson content."
---

# Generate Video Script

## When to Use
Use this skill when you have raw certification content and need to create a video script.

## Steps

1. **Prepare Content**
   - Gather the topic title, subtopic title, and skills list
   - Include any scraped content from Microsoft Learn
   - Note the exam weight percentage

2. **Generate Script**
   - Call `generate_video_script` with all the content
   - The script will include 7 sections: Hook, Intro, Lesson, Code Demo, Quiz, Recap, CTA

3. **Generate Extra Examples**
   - Call `generate_practical_examples` to get additional code demos
   - These supplement the main script with hands-on exercises

4. **Generate Quiz Questions**
   - Call `generate_quiz_questions` for exam-style questions
   - Include 1-2 per video

5. **Review and Save**
   - Save the script as JSON in `output/scripts/`
   - File naming: `ai103_t{topic}_s{subtopic}_{title_slug}.json`

## Quality Checklist
- [ ] Has a compelling hook (15 seconds)
- [ ] Includes at least 1 Python code example
- [ ] Has at least 1 quiz question
- [ ] Total target: 8-12 minutes
- [ ] SEO-optimized title and description
- [ ] Tags include AI-103, Azure AI, NeuralNoob
