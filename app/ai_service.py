import os
import json
from google import genai
from google.genai import types
from flask import current_app

def generate_ai_insights(inventory_data, waste_data):
    """Sends user data to Google Gemini API and returns structured JSON insights."""
    try:
        api_key = current_app.config.get('GEMINI_API_KEY') or os.getenv('GEMINI_API_KEY')
        
        if not api_key:
            return {"error": "API Key is missing. Please ensure GEMINI_API_KEY is set in config.py"}
            
        client = genai.Client(
            api_key=api_key.strip(),
            http_options={'api_version': 'v1'}
        )
        
        prompt = f"""
        You are an expert food waste reduction assistant for an app called Cibus.
        Analyze the user's current food inventory and recent waste logs.
        
        Current Inventory:
        {inventory_data}
        
        Recent Waste Logs:
        {waste_data}
        
        Generate exactly 1 recipe, 2 portion control tips based on waste, 2 buying habit tips based on waste, and 1 positive behavioral insight paragraph.
        
        STRICT RECIPE RULE: You MUST ONLY use ingredients listed in the "Current Inventory" to create the recipe. You are allowed to assume the user has basic pantry staples (salt, pepper, cooking oil, water, basic spices, garlic, onions). DO NOT include any other outside ingredients.
        
        You MUST respond with pure, valid JSON matching this exact structure:
        {{
          "recipes": [
            {{"title": "Recipe Name", "category": "Food Category", "expiry_context": "Uses your expiring X", "ingredients": ["item 1", "item 2"], "procedures": ["step 1", "step 2"]}}
          ],
          "portion_control": [
            "Insight string 1", "Insight string 2"
          ],
          "buying_habit": [
            "Insight string 1", "Insight string 2"
          ],
          "behavioral": "Paragraph of encouragement and insight."
        }}
        """
        
        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=prompt,
            config=types.GenerateContentConfig(
                temperature=0.7,
            )
        )
        
        raw_text = response.text.strip()
        if raw_text.startswith("```json"):
            raw_text = raw_text[7:]
        if raw_text.endswith("```"):
            raw_text = raw_text[:-3]
            
        result = json.loads(raw_text.strip())
        return result
        
    except json.JSONDecodeError:
        return {"error": "The AI returned improperly formatted data. Please try again."}
    except Exception as e:
        print(f"Gemini API Error: {str(e)}")
        return {"error": str(e)}