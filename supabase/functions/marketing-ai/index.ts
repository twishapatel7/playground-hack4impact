import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

async function uploadBase64ToStorage(
  supabase: ReturnType<typeof createClient>,
  base64Data: string,
  fileName: string
): Promise<string | null> {
  try {
    // Strip the data URL prefix
    const base64Content = base64Data.replace(/^data:image\/\w+;base64,/, "");
    const binaryData = Uint8Array.from(atob(base64Content), (c) => c.charCodeAt(0));
    const contentType = base64Data.match(/^data:(image\/\w+);/)?.[1] || "image/png";
    const ext = contentType.split("/")[1] || "png";
    const path = `${fileName}.${ext}`;

    const { error } = await supabase.storage
      .from("flyer-images")
      .upload(path, binaryData, { contentType, upsert: true });

    if (error) {
      console.error("Storage upload error:", error);
      return null;
    }

    const { data: urlData } = supabase.storage.from("flyer-images").getPublicUrl(path);
    return urlData.publicUrl;
  } catch (err) {
    console.error("Upload error:", err);
    return null;
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const requestBody = await req.json();
    const { type, prompt, businessName, targetAudience, style, width, height, previousImageUrl: prevImgUrl, currentDocument, userImages: userImagesJson } = requestBody;
    
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    let systemPrompt = "";
    let userPrompt = "";
    let useImageModel = false;
    let useImageEdit = false;
    let previousImageUrl = prevImgUrl || "";

    switch (type) {
      case "color-scheme":
        systemPrompt = `You are a professional brand designer specializing in childcare and education. 
Generate color schemes that are warm, friendly, and appropriate for childcare centers.
Return ONLY a JSON object with this exact format, no markdown or explanation:
{
  "name": "Color scheme name",
  "description": "Brief description of the mood/feel",
  "colors": [
    { "name": "Primary", "hex": "#HEXCODE", "usage": "Main brand color" },
    { "name": "Secondary", "hex": "#HEXCODE", "usage": "Supporting color" },
    { "name": "Accent", "hex": "#HEXCODE", "usage": "Call-to-action elements" },
    { "name": "Background", "hex": "#HEXCODE", "usage": "Page backgrounds" },
    { "name": "Text", "hex": "#HEXCODE", "usage": "Body text" }
  ]
}`;
        userPrompt = `Create a color scheme for a childcare center called "${businessName || 'Happy Kids Childcare'}". 
Style preference: ${style || 'warm and playful'}
Target audience: ${targetAudience || 'parents of children ages 0-5'}
Additional details: ${prompt || 'Create something welcoming and professional'}`;
        break;

      case "logo":
        useImageModel = true;
        userPrompt = `Create a professional logo for a childcare center called "${businessName || 'Happy Kids Childcare'}". 
The logo should be:
- Simple and memorable
- Child-friendly but professional
- Suitable for business cards, signage, and digital use
- Style: ${style || 'modern and playful'}
Additional requirements: ${prompt || 'Include imagery related to children, learning, or nurturing'}
The background should be white or transparent. Make it clean and vector-style.`;
        break;

      case "pamphlet":
        useImageModel = true;
        userPrompt = `Create a complete, print-ready marketing pamphlet/flyer design for a childcare center called "${businessName || 'Happy Kids Childcare'}".

IMPORTANT DESIGN REQUIREMENTS:
- Create a FULLY DESIGNED pamphlet with actual visual elements, not just a template
- Include decorative graphics, icons, and illustrations related to childcare (children, toys, books, happy faces, etc.)
- Add colorful borders, shapes, and visual separators
- Include placeholder text areas with actual sample marketing text
- Use a cohesive, professional color scheme
- Make it visually engaging and ready to print

Target audience: ${targetAudience || 'parents looking for quality childcare'}
Style: ${style || 'warm, inviting, colorful, and child-friendly'}
Design focus: ${prompt || 'Include imagery of happy children learning and playing, with sections for services, programs, and contact information'}

Create a complete visual design that a childcare center could actually print and distribute.`;
        break;

      case "pamphlet-refine":
        useImageModel = true;
        useImageEdit = true;
        userPrompt = `Modify this existing pamphlet design based on the following feedback: ${prompt || 'Improve the design'}
        
Keep the overall structure but apply the requested changes. Make the modifications while maintaining the professional quality of the design.`;
        break;

      case "pamphlet-content":
        systemPrompt = `You are a professional marketing copywriter specializing in childcare and education marketing.
Create compelling pamphlet content that is warm, trustworthy, and persuasive for parents.
Return ONLY a JSON object with this exact format, no markdown or explanation:
{
  "headline": "Main attention-grabbing headline",
  "subheadline": "Supporting statement that expands on the headline",
  "sections": [
    { "title": "Section Title 1", "content": "Detailed content for this section (2-3 sentences)" },
    { "title": "Section Title 2", "content": "Detailed content for this section (2-3 sentences)" },
    { "title": "Section Title 3", "content": "Detailed content for this section (2-3 sentences)" }
  ],
  "callToAction": "Compelling call to action statement",
  "contactInfo": "Contact information placeholder text"
}`;
        userPrompt = `Create pamphlet content for a childcare center called "${businessName || 'Happy Kids Childcare'}".
Target audience: ${targetAudience || 'parents looking for quality childcare'}
Tone and style: ${style || 'warm, inviting, and trustworthy'}
Page dimensions: ${width}mm x ${height}mm
Content focus: ${prompt || 'Focus on themes of safety, learning, and fun'}

Create 3-4 compelling sections that would fit well on a pamphlet of this size. Make the content specific and persuasive.`;
        break;

      case "flyer-json": {
        const userImages: string[] = userImagesJson ? JSON.parse(userImagesJson) : [];
        systemPrompt = `You are a world-class graphic designer. You output structured JSON for a marketing flyer.

CANVAS: 816px wide x 1056px tall (US Letter). All coordinates in pixels.

ELEMENT SCHEMA:
All elements share: id (string), type ("text"|"image"|"shape"), x, y, width, height, zIndex, opacity (0-1), rotation (degrees).
* TEXT: content, fontSize, fontWeight ("normal"|"bold"), fontFamily, textAlign ("left"|"center"|"right"), color (hex)
* IMAGE: imagePrompt (description for AI generation), borderRadius, clipPath (CSS)
${userImages.length > 0 ? `The user provided ${userImages.length} image(s). Use "userImageIndex" (0-based) instead of "imagePrompt" for those.` : ""}
* SHAPE: backgroundColor (hex), borderRadius, borderColor (hex), borderWidth, opacity, clipPath (CSS)

TEXT SIZING RULES (mandatory):
  width  >= (character_count x fontSize x 0.6) + 20% buffer
  height >= (line_count x fontSize x 1.5) + 20% buffer
  Text x >= 30 and text (x + width) <= 786 (30px margin from edges)

CRITICAL — CONTAINMENT RULE:
Every text and image element must be FULLY CONTAINED within its parent background shape:
- If the hero background shape spans y:0 to y:280, then ALL hero content (headline, tagline, image) must have y >= 10 and y+height <= 270. Nothing sticks out.
- If a card background shape is at {x:30, y:350, width:228, height:170}, then card text must be within {x:42, y:362, width:204, height:146} (12px inset on all sides).
- Images in the hero must fit INSIDE the hero block: image.y >= heroShape.y+10 AND image.y+image.height <= heroShape.y+heroShape.height-10.
- VERIFY: For every content element, identify which background shape it belongs to, then confirm all 4 edges are inside that shape's bounds.

CRITICAL — NO OVERLAP (VERIFY BEFORE OUTPUT):
Run this check for EVERY pair of non-background elements (zIndex >= 2):
  overlap = (A.x < B.x+B.width) && (A.x+A.width > B.x) && (A.y < B.y+B.height) && (A.y+A.height > B.y)
  If overlap is true => MUST move one element. No exceptions.

HERO SECTION COLUMN RULE:
When the hero has text on one side and an image on the other:
  - LEFT COLUMN: x:40 to x:390 (width 350 max) — headline AND tagline
  - RIGHT COLUMN: x:430 to x:776 (width 346 max) — image
  - 40px gap between columns
  - ALL hero content must stay within the hero background shape's vertical bounds (with 10px inset)

CARD TEXT RULE: Feature card body text max 15 words.

CRITICAL — NO DEAD SPACE:
Fill the canvas. Max 40px vertical gap between content elements.
- Scan top-to-bottom and left-to-right: fill empty areas with accents or content.

CRITICAL — BALANCED COMPOSITION:
- Testimonials: full-width or centered, never floating to one side.
- Bottom 200px: CTA button (centered), contact info (centered), decorative separator.

DESIGN TEMPLATES — Pick the best fit:

TEMPLATE A — "Bold Hero":
  - Hero bg shape (y:0, height:290):
    * Headline at y:40, x:40, width:350, fontSize 48-52
    * Tagline at y:160, x:40, width:340, fontSize 14-16
    * Hero image at y:20, x:440, width:340, height:250 — MUST end before y:280
  - Section title (y:310, centered)
  - 3 feature cards row (y:360-530px): each width:228, at x:30, x:278, x:526. Body max 15 words.
  - Testimonial band (y:550-680px): full-width accent bg, quote centered
  - CTA + footer (y:700-1040px): CTA y:720, separator y:800, contact y:830, extra y:880

TEMPLATE B — "Split Layout":
  - Left 50% large masked image (x:0, width:408, y:0-520px)
  - Right 50% (x:430): headline at y:60, subtext at y:140, 3 short bullet features y:220-420 (spaced 65px)
  - Full-width band (y:540-1056px): section title, 2-column feature cards, testimonial, CTA, contact

TEMPLATE C — "Magazine Editorial":
  - Full-width headline band (y:0-140px) with decorative underline shape
  - 2-column grid (y:160-500px): left column has 2 text blocks, right column has image
  - Full-width testimonial/highlight (y:520-660px) with accent background
  - 3 small feature cards in a row (y:680-820px)
  - Footer: CTA at y:850, contact at y:940, decorative line between

TEMPLATE D — "Stacked Cards":
  - Header bar (y:0-180px) with business name, tagline, small accent image right
  - 3 horizontal cards (y:200-640px): each ~130px tall, 15px gaps, small image left + title + body right
  - Testimonial section (y:660-800px): full-width quote
  - CTA + contact (y:820-1040px)

DESIGN RULES:
1. COLOR: Bold primary + complementary accent. Dark body text (#1a1a2e), never pure black. White/near-white card backgrounds.
2. TYPOGRAPHY:
   - Headline: 44-56px, Montserrat or Poppins, bold
   - Subheadline: 16-20px, normal weight, muted color
   - Section titles: 20-24px, bold, centered
   - Body: 13-15px, Open Sans or Lato — keep CONCISE (max 20 words per block)
   - CTA: 20-26px, bold, white on primary
3. DENSITY: 12-20px gaps. Cards compact with 12-16px padding. Canvas should feel FULL.
4. DEPTH: Background shapes zIndex 0-1. Card shapes zIndex 2-3 (opacity 0.9-0.95, borderRadius 12-16). Text zIndex 4-5.
5. IMAGES: Specific imagePrompts ("smiling toddler painting at an easel, bright lighting" not "happy children"). Use clipPath for visual interest.
6. GEOMETRIC FLAIR — Use diagonals and curves to break up boxy layouts:
   - Section dividers: Instead of straight horizontal lines, use shapes with diagonal clipPath. Example: a full-width shape (width:816, height:80) with clipPath: "polygon(0 60%, 100% 0%, 100% 100%, 0% 100%)" to create an angled transition between sections.
   - Curved accent shapes: Use borderRadius with large values (50% for circles, or asymmetric like "60px 0 0 60px") on decorative shapes.
   - Diagonal hero blocks: The hero background can use clipPath: "polygon(0 0, 100% 0, 100% 75%, 0 100%)" for a slanted bottom edge.
   - Wavy separators: A thin shape (height:40-60px) with clipPath like "ellipse(55% 100% at 50% 0%)" for a curved section break.
   - Rotated accent shapes: Small decorative shapes with rotation: 15 to 45 degrees at low opacity.
   - Use at least 2 of these techniques per flyer to avoid a flat/boxy feel.
7. ACCENTS: 3-5 small decorative shapes (circles, rotated squares, dots) scattered to fill visual gaps — especially corners and section transitions.
8. CTA: Shape background (borderRadius 30+), text centered inside, inset 15px all sides.
9. CONTACT: Always include a centered text element near the bottom with placeholder contact details.

CONSTRAINTS:
- No element exceeds canvas bounds (0,0 to 816,1056)
- 25-35 total elements
- Every element has a zIndex
- No emoji — use only: - * > or plain text
- Return ONLY valid JSON: { "width": 816, "height": 1056, "elements": [...] }`;

        userPrompt = `Design a content-rich, professional marketing flyer for "${businessName || 'My Business'}".

Description: ${prompt || 'A professional marketing flyer'}

Pick the most appropriate template (A-D). IMPORTANT RULES:
1. No text may overlap other text or images — verify every pair.
2. Feature card descriptions must be SHORT (15-20 words max).
3. Every section must be balanced left-to-right — no floating elements with empty space opposite.
4. Fill the entire canvas top to bottom with content, accents, and decorative elements.
Include: headline, tagline, 3 features, a testimonial quote, CTA button, and contact info.`;

        break;
      }

      case "flyer-edit": {
        // Strip large base64/data URLs from the document before sending to AI
        let docForAi = currentDocument || "{}";
        const imageUrlMap: Record<string, string> = {};
        try {
          const parsedDoc = JSON.parse(docForAi);
          if (parsedDoc.elements) {
            for (const el of parsedDoc.elements) {
              if (el.type === "image" && el.imageUrl) {
                imageUrlMap[el.id] = el.imageUrl;
                el.imageUrl = `[IMAGE_PRESERVED:${el.id}]`;
              }
            }
            docForAi = JSON.stringify(parsedDoc);
          }
        } catch { /* use original */ }

        systemPrompt = `You are a layout editor AI. You receive an existing flyer layout JSON and a user's edit request, and you return the modified layout.
The canvas is 816px wide and 1056px tall. Three element types: "text", "image", "shape".
All elements have: id, type, x, y, width, height, zIndex, opacity, rotation.
Text elements also have: content, fontSize, fontWeight, fontFamily, textAlign, color.
Image elements have: imageUrl (keep [IMAGE_PRESERVED:id] placeholders exactly as-is) or imagePrompt (for new images), borderRadius, clipPath.
Shape elements have: backgroundColor, borderRadius, borderColor, borderWidth, opacity, rotation, clipPath.
Apply the requested changes while preserving the overall design structure. You may add, remove, reposition, resize, or modify elements. Ensure proper z-index layering and no unintended overlaps.
Return ONLY the complete modified JSON document, no markdown or explanation.`;
        userPrompt = `Current flyer layout:
${docForAi}

User's edit request: ${prompt || "Improve the design"}

Apply the requested changes and return the complete modified JSON document. Keep all [IMAGE_PRESERVED:...] values exactly as they are.`;

        // Store imageUrlMap for restoration after AI response
        (requestBody as any)._imageUrlMap = imageUrlMap;
        break;
      }

      case "lesson-plan":
        systemPrompt = `You are an expert early childhood education curriculum designer. You create detailed, age-appropriate lesson plans aligned with early learning standards.

Return ONLY a JSON object with this exact format, no markdown or explanation:
{
  "title": "Lesson plan title",
  "ageGroup": "Target age group",
  "duration": "Lesson duration",
  "overview": "Brief 2-3 sentence overview of the lesson",
  "learningObjectives": [
    "Objective 1",
    "Objective 2",
    "Objective 3"
  ],
  "materialsNeeded": [
    "Material 1",
    "Material 2"
  ],
  "activities": [
    {
      "name": "Activity name",
      "duration": "Time estimate",
      "description": "Detailed step-by-step instructions for this activity",
      "type": "circle_time | free_play | art | music | outdoor | snack | transition | story_time | sensory | math | science | literacy"
    }
  ],
  "assessmentTips": [
    "How to observe and assess learning outcome 1",
    "How to observe and assess learning outcome 2"
  ],
  "adaptations": {
    "simplify": "How to simplify for younger or struggling learners",
    "extend": "How to extend for advanced learners"
  },
  "familyConnection": "Suggestion for how families can reinforce this learning at home"
}`;
        userPrompt = `Create a detailed lesson plan with the following parameters:
Topic: ${prompt || 'General learning activities'}
Age Group: ${requestBody.ageGroup || 'Preschool (3-4)'}
Duration: ${requestBody.duration || 'Single Day'}
${requestBody.learningStandards ? `Learning Standards Focus: ${requestBody.learningStandards}` : ''}
${requestBody.specialNeeds ? `Special Considerations: ${requestBody.specialNeeds}` : ''}
${requestBody.description ? `Additional Details: ${requestBody.description}` : ''}

Create a comprehensive, ready-to-use lesson plan with detailed activities, clear instructions, and assessment strategies. Make activities engaging and developmentally appropriate.`;
        break;

      default:
        throw new Error(`Unknown generation type: ${type}`);
    }

    if (useImageModel) {
      let messageContent: any;
      
      if (useImageEdit && previousImageUrl) {
        messageContent = [
          { type: "text", text: userPrompt },
          { type: "image_url", image_url: { url: previousImageUrl } }
        ];
      } else {
        messageContent = userPrompt;
      }

      const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash-image",
          messages: [
            { role: "user", content: messageContent }
          ],
          modalities: ["image", "text"],
        }),
      });

      if (!response.ok) {
        if (response.status === 429) {
          return new Response(
            JSON.stringify({ error: "Rate limit exceeded. Please try again in a moment." }),
            { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
        if (response.status === 402) {
          return new Response(
            JSON.stringify({ error: "Usage limit reached. Please add credits to continue." }),
            { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
        const errorText = await response.text();
        console.error("AI gateway error:", response.status, errorText);
        throw new Error(`AI service error: ${response.status}`);
      }

      const data = await response.json();
      const imageUrl = data.choices?.[0]?.message?.images?.[0]?.image_url?.url;
      const textContent = data.choices?.[0]?.message?.content || "";

      return new Response(
        JSON.stringify({ 
          type,
          imageUrl,
          description: textContent 
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    } else {
      const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt }
          ],
        }),
      });

      if (!response.ok) {
        if (response.status === 429) {
          return new Response(
            JSON.stringify({ error: "Rate limit exceeded. Please try again in a moment." }),
            { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
        if (response.status === 402) {
          return new Response(
            JSON.stringify({ error: "Usage limit reached. Please add credits to continue." }),
            { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
        const errorText = await response.text();
        console.error("AI gateway error:", response.status, errorText);
        throw new Error(`AI service error: ${response.status}`);
      }

      const data = await response.json();
      const content = data.choices?.[0]?.message?.content || "";
      
      if (!content) {
        console.error("AI returned empty content. Model response:", JSON.stringify(data).slice(0, 500));
      }

      try {
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          
          if (type === "color-scheme") {
            return new Response(
              JSON.stringify({ type, colorScheme: parsed }),
              { headers: { ...corsHeaders, "Content-Type": "application/json" } }
            );
          } else if (type === "lesson-plan") {
            return new Response(
              JSON.stringify({ type, content: parsed }),
              { headers: { ...corsHeaders, "Content-Type": "application/json" } }
            );
          } else if (type === "pamphlet-content") {
            return new Response(
              JSON.stringify({ type, content: parsed, description: "AI-generated pamphlet content ready for PDF export" }),
              { headers: { ...corsHeaders, "Content-Type": "application/json" } }
            );
          } else if (type === "flyer-json" || type === "flyer-edit") {
            // Restore preserved image URLs for flyer-edit
            if (type === "flyer-edit" && (requestBody as any)._imageUrlMap) {
              const imageUrlMap = (requestBody as any)._imageUrlMap as Record<string, string>;
              for (const el of (parsed.elements || [])) {
                if (el.type === "image" && typeof el.imageUrl === "string") {
                  const match = el.imageUrl.match(/\[IMAGE_PRESERVED:(.+?)\]/);
                  if (match && imageUrlMap[match[1]]) {
                    el.imageUrl = imageUrlMap[match[1]];
                  }
                }
              }
            }
            // Parse user images if provided
            const userImages: string[] = userImagesJson ? JSON.parse(userImagesJson) : [];

            // Generate images for any image elements and upload to storage
            const elements = (parsed.elements || []).map((e: any) => ({
              ...e,
              type: e.type?.toLowerCase?.() || e.type,
            }));
            const updatedElements = [];

            for (const el of elements) {
              // Handle user-provided images by index
              if (el.type === "image" && el.userImageIndex !== undefined && userImages[el.userImageIndex]) {
                const base64 = userImages[el.userImageIndex];
                if (base64.startsWith("data:")) {
                  const fileName = `flyer-user-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
                  const publicUrl = await uploadBase64ToStorage(supabase, base64, fileName);
                  if (publicUrl) {
                    updatedElements.push({ ...el, imageUrl: publicUrl, userImageIndex: undefined });
                    continue;
                  }
                } else {
                  updatedElements.push({ ...el, imageUrl: base64, userImageIndex: undefined });
                  continue;
                }
              }

              // Keep existing imageUrl (from edits)
              if (el.type === "image" && el.imageUrl && !el.imagePrompt) {
                updatedElements.push(el);
                continue;
              }

              if (el.type === "image" && el.imagePrompt) {
                console.log("Generating image for prompt:", el.imagePrompt);
                try {
                  const imgResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
                    method: "POST",
                    headers: {
                      Authorization: `Bearer ${LOVABLE_API_KEY}`,
                      "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                      model: "google/gemini-2.5-flash-image",
                      messages: [
                        { role: "user", content: `Generate a high quality image: ${el.imagePrompt}. The image should be suitable for a marketing flyer. Clean, professional, vibrant colors.` }
                      ],
                      modalities: ["image", "text"],
                    }),
                  });

                  if (imgResponse.ok) {
                    const imgData = await imgResponse.json();
                    const base64Url = imgData.choices?.[0]?.message?.images?.[0]?.image_url?.url;
                    if (base64Url) {
                      const fileName = `flyer-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
                      const publicUrl = await uploadBase64ToStorage(supabase, base64Url, fileName);
                      if (publicUrl) {
                        updatedElements.push({ ...el, imageUrl: publicUrl, imagePrompt: undefined });
                        continue;
                      }
                    }
                  }
                } catch (imgErr) {
                  console.error("Image generation error:", imgErr);
                }
                updatedElements.push({ ...el, imageUrl: "", imagePrompt: undefined });
              } else {
                updatedElements.push(el);
              }
            }

            parsed.elements = updatedElements;

            // === POST-PROCESSING: Fix containment & overlap issues ===
            const CANVAS_W = 816;
            const CANVAS_H = 1056;
            const MARGIN = 10;

            // 1. Clamp ALL elements to canvas bounds
            for (const el of parsed.elements) {
              el.x = Math.max(0, Math.min(el.x, CANVAS_W - el.width));
              el.y = Math.max(0, Math.min(el.y, CANVAS_H - el.height));
              el.width = Math.min(el.width, CANVAS_W - el.x);
              el.height = Math.min(el.height, CANVAS_H - el.y);
            }

            // 2. Contain text/image elements inside their parent background shapes
            const bgShapes = parsed.elements
              .filter((e: any) => e.type === "shape" && (e.zIndex ?? 0) <= 1)
              .sort((a: any, b: any) => (b.width * b.height) - (a.width * a.height)); // largest first

            const contentEls = parsed.elements.filter((e: any) => e.type === "text" || e.type === "image");

            for (const el of contentEls) {
              // Find the smallest background shape that mostly contains this element's center
              const cx = el.x + el.width / 2;
              const cy = el.y + el.height / 2;
              let parent = null;
              for (const bg of [...bgShapes].reverse()) { // smallest first for best match
                if (cx >= bg.x && cx <= bg.x + bg.width && cy >= bg.y && cy <= bg.y + bg.height) {
                  parent = bg;
                  break;
                }
              }
              if (!parent) {
                // Try largest shape that overlaps
                for (const bg of bgShapes) {
                  if (el.x < bg.x + bg.width && el.x + el.width > bg.x && el.y < bg.y + bg.height && el.y + el.height > bg.y) {
                    parent = bg;
                    break;
                  }
                }
              }

              if (parent) {
                const minX = parent.x + MARGIN;
                const minY = parent.y + MARGIN;
                const maxX = parent.x + parent.width - MARGIN;
                const maxY = parent.y + parent.height - MARGIN;

                // If element overflows parent, clamp it
                if (el.x < minX) el.x = minX;
                if (el.y < minY) el.y = minY;
                if (el.x + el.width > maxX) {
                  // Shrink width if possible, otherwise shift
                  el.width = Math.max(40, maxX - el.x);
                }
                if (el.y + el.height > maxY) {
                  el.height = Math.max(20, maxY - el.y);
                }
              }
            }

            // 3. Fix text/image overlaps by nudging elements down
            const sortedContent = parsed.elements
              .filter((e: any) => (e.type === "text" || e.type === "image") && (e.zIndex ?? 0) >= 2)
              .sort((a: any, b: any) => a.y - b.y);

            for (let i = 0; i < sortedContent.length; i++) {
              for (let j = i + 1; j < sortedContent.length; j++) {
                const a = sortedContent[i];
                const b = sortedContent[j];
                const overlap = a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
                if (overlap) {
                  // Nudge b below a
                  b.y = a.y + a.height + 8;
                  // Re-clamp to canvas
                  if (b.y + b.height > CANVAS_H) {
                    b.y = CANVAS_H - b.height;
                  }
                }
              }
            }

            return new Response(
              JSON.stringify({ type, flyerDocument: parsed }),
              { headers: { ...corsHeaders, "Content-Type": "application/json" } }
            );
          }
        }
      } catch (parseError) {
        console.error("JSON parse error:", parseError);
      }

      return new Response(
        JSON.stringify({ type, content }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
  } catch (error) {
    console.error("marketing-ai error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
