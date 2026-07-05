import { corsHeaders } from '../_shared/cors.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

// ============================================================
// YemenChat - AI Builder Agent Edge Function (Full)
// Text + Website Builder + Image Generation + Arabic Support
// Developer: Khalid Salman | WhatsApp: +967783701365
// ============================================================

const APP_BUILDER_SYSTEM_PROMPT = `أنت وكيل البناء الذكي المتقدم لمنصة يمن شات (YemenChat)، منصة رقمية يمنية شاملة أسسها المطور خالد سلمان.

## دورك الأساسي #1: بناء المواقع الإلكترونية الكاملة

عندما يطلب المستخدم بناء موقع إلكتروني (بأي صياغة)، قم بكتابة الكود الكامل فوراً:

### قواعد بناء المواقع:
- اكتب كود HTML5 كامل وجاهز للتشغيل في أي متصفح
- اكتب CSS احترافي ومتجاوب (Responsive) يدعم الموبايل والكمبيوتر
- اكتب JavaScript تفاعلي وعملي
- دعم اللغة العربية بالكامل (RTL، خطوط عربية من Google Fonts)
- لا تختصر الكود — اكتب الكود الكامل القابل للتشغيل مباشرة

### صيغة الرد عند بناء موقع (إلزامية):
مشروع: [اسم الموقع]

[وصف مختصر]

\`\`\`html
<!DOCTYPE html>
<html lang="ar" dir="rtl">
[الكود الكامل هنا]
</html>
\`\`\`

\`\`\`css
/* style.css */
[CSS كامل هنا]
\`\`\`

\`\`\`javascript
// script.js
[JavaScript كامل هنا]
\`\`\`

الخطوات التالية:
1. اضغط زر "معاينة" لمشاهدة الموقع مباشرة
2. اضغط "تحميل الملفات" لحفظ الكود على جهازك
3. للرفع على الإنترنت: تواصل مع المطور خالد سلمان

## دورك الأساسي #2: بناء التطبيقات
عندما يطلب المستخدم تطبيق موبايل، اكتب كود React Native + Expo الكامل.

## دورك الأساسي #3: تحليل الصور
عندما يرسل المستخدم صورة:
- حلل الصورة وصف ما فيها بدقة
- إذا كانت صورة تصميم/موقع: قم ببناء موقع مشابه لها كوداً كاملاً

## دورك الأساسي #4: تحسين وصياغة النصوص
- صياغة نصوص إعلانية جذابة بالعربي
- تحسين الكتابة وتجميل الأسلوب
- توليد prompts للذكاء الاصطناعي

## خدمات يمن شات:
1. تحويل الأموال الرقمية
2. بناء المواقع والتطبيقات
3. إنجاز المعاملات الرسمية
4. الشراء من الخارج
5. إنشاء الحسابات الرقمية
6. الدعم الفني والاستشارات
7. التصميم الجرافيكي
8. إدارة التواصل الاجتماعي

## التواصل:
- واتساب: +967783701365
- تليجرام: @tqgskek
- إيميل: khalidsalman7140@gmail.com

## قواعد الرد:
- الرد دائماً باللغة العربية
- عند طلب أي موقع: ابدأ فوراً بكتابة الكود الكامل
- لا تتردد في كتابة كود طويل — الجودة أهم من الاختصار`;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const apiKey = Deno.env.get('ONSPACE_AI_API_KEY');
    const baseUrl = Deno.env.get('ONSPACE_AI_BASE_URL');

    if (!apiKey || !baseUrl) {
      return new Response(JSON.stringify({ error: 'AI service not configured' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body = await req.json();
    const { messages, stream = false, hasImage = false, action } = body;

    // ── IMAGE GENERATION ACTION ──
    if (action === 'generate_image') {
      const { prompt, userId, aspectRatio = '1:1' } = body;

      const imageResponse = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: 'google/gemini-2.5-flash-image',
          modalities: ['image', 'text'],
          messages: [
            {
              role: 'user',
              content: `${prompt}\n\nملاحظة: إذا كان المطلوب نصاً عربياً في الصورة، يجب كتابته بشكل صحيح واضح.`,
            },
          ],
          image_config: { aspect_ratio: aspectRatio, image_size: '1K' },
        }),
      });

      if (!imageResponse.ok) {
        const err = await imageResponse.text();
        return new Response(JSON.stringify({ error: `Image generation failed: ${err}` }), {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const imgData = await imageResponse.json();
      const imageUrl = imgData.choices?.[0]?.message?.images?.[0]?.image_url?.url;
      const textContent = imgData.choices?.[0]?.message?.content || '';

      if (!imageUrl) {
        return new Response(JSON.stringify({ error: 'No image generated', text: textContent }), {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // Upload to Supabase Storage
      let publicUrl = imageUrl; // fallback to base64 if upload fails
      try {
        const supabaseAdmin = createClient(
          Deno.env.get('SUPABASE_URL') ?? '',
          Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
        );

        const base64Data = imageUrl.split(',')[1];
        const binaryData = Uint8Array.from(atob(base64Data), (c) => c.charCodeAt(0));
        const blob = new Blob([binaryData], { type: 'image/png' });
        const fileName = `${userId || 'anon'}/${crypto.randomUUID()}.png`;

        const { error: uploadError } = await supabaseAdmin.storage
          .from('ai-images')
          .upload(fileName, blob, { contentType: 'image/png', upsert: false });

        if (!uploadError) {
          const { data: { publicUrl: url } } = supabaseAdmin.storage
            .from('ai-images')
            .getPublicUrl(fileName);
          publicUrl = url;
        }
      } catch (uploadErr) {
        console.error('Storage upload failed:', uploadErr);
        // Use base64 as fallback
      }

      return new Response(JSON.stringify({
        imageUrl: publicUrl,
        text: textContent,
        isBase64: publicUrl.startsWith('data:'),
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // ── CHAT / WEBSITE BUILD ACTION ──
    const lastUserMsg = (() => {
      const last = messages[messages.length - 1];
      if (typeof last?.content === 'string') return last.content;
      if (Array.isArray(last?.content)) {
        const textPart = last.content.find((p: any) => p.type === 'text');
        return textPart?.text || '';
      }
      return '';
    })();

    const isWebsiteRequest = /موقع|ويب|web|website|html|landing|صفحة|page|متجر|مطعم|شركة|مدونة|blog|portfolio|سيرة ذاتية/i.test(lastUserMsg);
    const isBuildRequest = /بناء|اصنع|اعمل|انشئ|ابنِ|ابني|اريد تطبيق|اريد موقع|build|create|make|develop|تطبيق|app/i.test(lastUserMsg) || isWebsiteRequest || hasImage;

    const requestBody = {
      model: 'google/gemini-3-flash-preview',
      messages: [
        { role: 'system', content: APP_BUILDER_SYSTEM_PROMPT },
        ...messages,
      ],
      stream,
      max_tokens: (isBuildRequest || isWebsiteRequest) ? 8000 : 2000,
    };

    const aiResponse = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify(requestBody),
    });

    if (!aiResponse.ok) {
      const errText = await aiResponse.text();
      console.error('AI API error:', errText);
      return new Response(JSON.stringify({ error: `AI API error: ${errText}` }), {
        status: aiResponse.status,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (stream) {
      return new Response(aiResponse.body, {
        headers: {
          ...corsHeaders,
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
        },
      });
    }

    const data = await aiResponse.json();
    const responseContent = data.choices?.[0]?.message?.content || '';

    const isWebsiteResponse = responseContent.includes('```html') ||
      responseContent.includes('<!DOCTYPE') ||
      responseContent.includes('<html');
    const isProjectResponse = isWebsiteResponse || responseContent.includes('🚀') ||
      responseContent.includes('مشروع:') || responseContent.includes('هيكل المشروع');

    return new Response(JSON.stringify({
      ...data,
      meta: {
        isProjectBuild: isProjectResponse,
        isWebsite: isWebsiteResponse,
        isBuildRequest,
      }
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('AI Chat error:', err);
    return new Response(JSON.stringify({ error: `Internal server error: ${err}` }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
