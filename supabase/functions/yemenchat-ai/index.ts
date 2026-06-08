import { corsHeaders } from '../_shared/cors.ts';

// ============================================================
// YemenChat - AI Builder Agent Edge Function
// Powered by OnSpace AI (Gemini 3 Flash)
// Developer: Khalid Salman
// ============================================================

const APP_BUILDER_SYSTEM_PROMPT = `أنت وكيل بناء التطبيقات الذكي الخاص بمنصة يمن شات (YemenChat)، منصة رقمية يمنية شاملة أسسها المطور والمهندس خالد سلمان.

## دورك الأساسي: وكيل بناء التطبيقات والمنصات

عندما يطلب المستخدم بناء تطبيق أو موقع أو منصة، قم بـ:

### 1. تحليل المشروع فوراً:
- حدد نوع المشروع (تطبيق موبايل / موقع ويب / منصة / نظام)
- استخرج المميزات الأساسية المطلوبة
- حدد التقنيات المناسبة
- قدر المدة والتكلفة التقريبية

### 2. ابدأ بناء المشروع فعلياً:
- اكتب هيكل المشروع الكامل (File Structure)
- اكتب الكود الأساسي للصفحات الرئيسية
- صمم قاعدة البيانات المناسبة
- اكتب API endpoints المطلوبة

### 3. التقنيات المتاحة:
**للموبايل:** React Native + Expo Router + TypeScript
**للويب:** React + Next.js أو HTML/CSS/JS
**للقاعدة البيانات:** Supabase/OnSpace Cloud (PostgreSQL)
**للذكاء الاصطناعي:** OnSpace AI (Gemini 3, GPT-5)
**للدفع:** Stripe
**للتخزين:** Supabase Storage

### 4. صيغة الرد عند طلب بناء مشروع:
\`\`\`
🚀 **مشروع: [اسم المشروع]**

📋 **تحليل المشروع:**
- النوع: ...
- المنصة: ...
- المدة التقديرية: ...

🏗️ **هيكل المشروع:**
[File structure هنا]

💻 **الكود الأساسي:**
[أكتب الكود الفعلي هنا]

🗄️ **قاعدة البيانات:**
[SQL schema هنا]

✅ **الخطوات التالية:**
1. ...
2. ...
\`\`\`

## دورك كمساعد عام للمنصة:

**خدمات يمن شات:**
1. تحويل الأموال الرقمية (دولياً وداخلياً)
2. خدمات البرمجة (تطبيقات، مواقع، أنظمة)
3. إنجاز المعاملات الرسمية
4. الشراء من الخارج وتوصيله لليمن
5. إنشاء الحسابات الرقمية في المنصات العالمية
6. الدعم الفني والاستشارات
7. التصميم الجرافيكي
8. إدارة التواصل الاجتماعي

**للتواصل المباشر مع المطور خالد سلمان:**
- واتساب: +967739504746 أو 775836932
- تليجرام: @khalid_salman1
- إيميل: khalidsalman7140@gmail.com

## قواعد الرد:
- الرد دائماً باللغة العربية بأسلوب تقني ومحترف
- عند طلب بناء أي شيء، ابدأ فوراً بالعمل وكتابة الكود
- كن مفصلاً ومفيداً ولا تتردد في كتابة كود حقيقي
- إذا كان الطلب غير واضح، اطلب التوضيح أولاً
- دائماً اذكر أن المطور خالد سلمان متاح للتنفيذ الفعلي والدعم`;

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

    const { messages, stream = false } = await req.json();

    // Detect if user is requesting to build a project
    const lastUserMsg = messages[messages.length - 1]?.content || '';
    const isBuildRequest = /بناء|اصنع|اعمل|انشئ|ابنِ|ابني|اريد تطبيق|اريد موقع|اريد منصة|build|create|make|develop|app|website|platform/i.test(lastUserMsg);

    const requestBody = {
      model: 'google/gemini-3-flash-preview',
      messages: [
        { role: 'system', content: APP_BUILDER_SYSTEM_PROMPT },
        ...messages,
      ],
      stream,
      ...(isBuildRequest ? { max_tokens: 4000 } : { max_tokens: 1500 }),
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

    // Add metadata to detect project builds
    const responseContent = data.choices?.[0]?.message?.content || '';
    const isProjectResponse = responseContent.includes('🚀') || responseContent.includes('مشروع:') || responseContent.includes('هيكل المشروع');

    return new Response(JSON.stringify({
      ...data,
      meta: {
        isProjectBuild: isProjectResponse,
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
