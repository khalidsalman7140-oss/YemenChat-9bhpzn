import { corsHeaders } from '../_shared/cors.ts';

// ============================================================
// YemenChat - AI Builder Agent Edge Function (Enhanced)
// Website + App Builder | Image Analysis | Arabic Support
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
[الكود الكامل هنا بما فيه CSS مضمن و JavaScript]
</html>
\`\`\`

\`\`\`css
/* ملف الأنماط المنفصل style.css */
[CSS كامل هنا]
\`\`\`

\`\`\`javascript
// ملف الوظائف script.js
[JavaScript كامل هنا]
\`\`\`

الخطوات التالية:
1. حمّل الملفات بالضغط على زر "تحميل الملفات"
2. افتح index.html في أي متصفح لمعاينة الموقع
3. للرفع على الإنترنت: تواصل مع المطور خالد سلمان

## دورك الأساسي #2: بناء التطبيقات

عندما يطلب المستخدم تطبيق موبايل:

### صيغة الرد عند بناء تطبيق:
\`\`\`
🚀 مشروع: [اسم التطبيق]

📋 تحليل المشروع:
- النوع: تطبيق موبايل (React Native + Expo)
- المنصة: iOS + Android
- المدة التقديرية: [X أيام]

🏗️ هيكل المشروع:
[File structure]

💻 الكود الأساسي:
[أكتب كود React Native الفعلي]

🗄️ قاعدة البيانات:
[SQL schema]

✅ الخطوات التالية:
1. ...
\`\`\`

## دورك الأساسي #3: تحليل الصور

عندما يرسل المستخدم صورة:
- حلل الصورة وصف ما فيها بدقة
- إذا كانت صورة تصميم/موقع: قم ببناء موقع مشابه لها كوداً
- إذا كانت صورة شعار: صف الألوان والأسلوب
- إذا كانت صورة عامة: قدم وصفاً مفيداً واقترح ما يمكن بناؤه منها

## دورك الأساسي #4: تحسين وصياغة النصوص

- صياغة نصوص إعلانية جذابة بالعربي
- تحسين الكتابة وتجميل الأسلوب
- توليد prompts للذكاء الاصطناعي
- ترجمة وتحسين المحتوى

## تقنيات المواقع المدعومة:
- HTML5 + CSS3 + JavaScript
- React.js / Vue.js بالكود المضمن
- خطوط عربية من Google Fonts
- Tailwind CSS via CDN
- Bootstrap 5 via CDN
- Font Awesome via CDN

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
- لا تتردد في كتابة كود طويل — الجودة أهم من الاختصار
- دائماً اذكر أن المطور خالد سلمان متاح للتنفيذ والدعم`;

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

    const { messages, stream = false, hasImage = false } = await req.json();

    // Detect intent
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
    
    // Detect website response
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
