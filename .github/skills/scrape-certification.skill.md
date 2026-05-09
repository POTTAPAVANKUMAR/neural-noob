---
name: "Scrape Certification"
description: "Step-by-step instructions for extracting a full certification's content tree from Microsoft Learn."
---

# Scrape Certification Content

## When to Use
Use this skill when you need to extract the full structure and content of a Microsoft certification exam from Microsoft Learn.

## Steps

1. **Get Exam Structure**
   - Call `get_exam_topics` with the exam ID (e.g., "AI-103")
   - This returns all topics, subtopics, and skills

2. **Search for Related Modules**
   - For each subtopic, call `search_learn_content` with the subtopic title
   - This finds the relevant Microsoft Learn modules

3. **Extract Module Content**
   - For each module found, call `get_module_content` with the module URL
   - This returns the list of units within the module

4. **Extract Unit Content**
   - For each unit, call `get_unit_content` with the unit URL
   - This extracts full text, code examples, and key concepts

5. **Structure the Output**
   - Organize content by topic → subtopic → module → unit
   - Include code examples tagged with their language
   - Save the structured content as JSON

## Output Format
```json
{
  "examId": "AI-103",
  "topics": [
    {
      "title": "Topic title",
      "subtopics": [
        {
          "title": "Subtopic title",
          "skills": ["skill1", "skill2"],
          "content": "Extracted content...",
          "codeExamples": [...]
        }
      ]
    }
  ]
}
```
