import { useEffect, useRef, useState } from "react";
import RoomLobby, { type RoomPlayer, type RoomStartPayload } from "./RoomLobby";
import ChallengeStudio from "./ChallengeStudio";
import WorldMapChallenge, { type MapPoint } from "./WorldMapChallenge";

export type Challenge = {
  category: string;
  title: string;
  prompt: string;
  options: string[];
  answer: number;
  seconds: number;
  note: string;
  kind?: "reaction" | "memory" | "drawing" | "typing" | "sorting" | "estimation" | "tap-count" | "map";
  memorySequence?: string[];
  targetNumber?: number;
  minValue?: number;
  maxValue?: number;
  drawPrompt?: string;
  targetLat?: number;
  targetLng?: number;
  targetName?: string;
};

const drawingPrompts = ["ديناصور يشتغل سائق تكسي", "قطة متورطة بسرقة بيتزا", "روبوت واقع بالحب", "ملك نسي تاجه", "سمكة تحلم تطير", "فضائي يطلب شاورما", "دجاجة تهرب من امتحان", "زرافة تلعب كرة سلة", "وحش لطيف يخاف من فأر", "سيارة عندها اكتئاب", "بطريق على شاطئ العقبة", "قرصان يبحث عن ريموت", "تنين يطفئ شمعة", "نملة تحمل ثلاجة", "كلب صار مدير شركة", "قمر يلبس نظارات", "موزة تعمل مقابلة عمل", "أخطبوط يعزف درامز", "صاروخ ضايع بالطريق", "كنبة تطير فوق عمّان"];

const challengeBank: Challenge[] = [
  { category: "خرائط", title: "وين عمّان؟", prompt: "حط الدبوس على عمّان — لا تضيّعها!", options: [], answer: 0, seconds: 32, note: "عمّان في شمال الأردن، شرق البحر المتوسط.", kind: "map", targetLat: 31.9539, targetLng: 35.9106, targetName: "عمّان" },
  { category: "خرائط", title: "طوكيو تحت المجهر", prompt: "حدد موقع العاصمة اليابانية طوكيو على الخريطة.", options: [], answer: 0, seconds: 32, note: "طوكيو تقع على الساحل الشرقي لجزيرة هونشو في اليابان.", kind: "map", targetLat: 35.6762, targetLng: 139.6503, targetName: "طوكيو" },
  { category: "خرائط", title: "وين برج إيفل؟", prompt: "وصل الدبوس إلى باريس، عاصمة فرنسا.", options: [], answer: 0, seconds: 32, note: "باريس في شمال فرنسا وعلى نهر السين.", kind: "map", targetLat: 48.8566, targetLng: 2.3522, targetName: "باريس" },
  { category: "خرائط", title: "تحدي النيل", prompt: "حدد القاهرة على الخريطة. قربك من دلتا النيل بيفرق!", options: [], answer: 0, seconds: 32, note: "القاهرة تقع شمال مصر قرب دلتا النيل.", kind: "map", targetLat: 30.0444, targetLng: 31.2357, targetName: "القاهرة" },
  { category: "خرائط", title: "التفاحة الكبيرة", prompt: "وين نيويورك؟ حددها على الساحل الشرقي لأمريكا.", options: [], answer: 0, seconds: 32, note: "نيويورك في شمال شرق الولايات المتحدة.", kind: "map", targetLat: 40.7128, targetLng: -74.006, targetName: "نيويورك" },
  { category: "خرائط", title: "آخر الدنيا؟", prompt: "حط الدبوس على سيدني في أستراليا.", options: [], answer: 0, seconds: 32, note: "سيدني تقع على الساحل الشرقي لأستراليا.", kind: "map", targetLat: -33.8688, targetLng: 151.2093, targetName: "سيدني" },
  { category: "خرائط", title: "طرف أفريقيا", prompt: "حدد كيب تاون عند الطرف الجنوبي لأفريقيا.", options: [], answer: 0, seconds: 32, note: "كيب تاون في جنوب غرب جنوب أفريقيا.", kind: "map", targetLat: -33.9249, targetLng: 18.4241, targetName: "كيب تاون" },
  { category: "خرائط", title: "إيقاع البرازيل", prompt: "وين ريو دي جانيرو؟ قرّب من الساحل البرازيلي.", options: [], answer: 0, seconds: 32, note: "ريو دي جانيرو على الساحل الأطلسي في جنوب شرق البرازيل.", kind: "map", targetLat: -22.9068, targetLng: -43.1729, targetName: "ريو دي جانيرو" },
  { category: "خرائط", title: "بين قارتين", prompt: "حدد إسطنبول، المدينة اللي تمتد بين أوروبا وآسيا.", options: [], answer: 0, seconds: 32, note: "إسطنبول تقع شمال غرب تركيا على مضيق البوسفور.", kind: "map", targetLat: 41.0082, targetLng: 28.9784, targetName: "إسطنبول" },
  { category: "خرائط", title: "وسط المكسيك", prompt: "حط الدبوس على مكسيكو سيتي.", options: [], answer: 0, seconds: 32, note: "مكسيكو سيتي تقع في وسط جنوب المكسيك.", kind: "map", targetLat: 19.4326, targetLng: -99.1332, targetName: "مكسيكو سيتي" },
  { category: "خرائط", title: "مدينة الألوان", prompt: "وين مومباي؟ دور على الساحل الغربي للهند.", options: [], answer: 0, seconds: 32, note: "مومباي تقع على الساحل الغربي للهند.", kind: "map", targetLat: 19.076, targetLng: 72.8777, targetName: "مومباي" },
  { category: "خرائط", title: "روما يا روما", prompt: "حدد روما في قلب إيطاليا.", options: [], answer: 0, seconds: 32, note: "روما تقع في وسط غرب إيطاليا.", kind: "map", targetLat: 41.9028, targetLng: 12.4964, targetName: "روما" },

  { category: "إبداع", title: "ارسمها بسرعة!", prompt: "ارسم الشيء المطلوب بدون ما تكتب اسمه أو حروف تدل عليه.", options: [], answer: 0, seconds: 30, note: "النقاط على إكمال الرسم؛ التقييم الفني الحقيقي رح يكون في اللعب الجماعي.", kind: "drawing" },
  { category: "رد فعل", title: "لا ترمش!", prompt: "استنى الإشارة واضغط بأسرع ما يمكن.", options: [], answer: 0, seconds: 15, note: "كل ما كانت استجابتك أسرع، نقاطك أعلى.", kind: "reaction" },
  { category: "ذاكرة", title: "رتّبها من ذاكرتك", prompt: "احفظ الرموز بالترتيب، وبعدها أعد ترتيبها كما ظهرت.", options: ["🍋", "🚀", "🐼", "🎈"], answer: 0, seconds: 20, note: "الذاكرة القوية تلتقط الترتيب، مش الرموز بس.", kind: "memory", memorySequence: ["🍋", "🚀", "🐼", "🎈"] },
  { category: "سرعة", title: "اضغط بلا توقف!", prompt: "اضغط الزر بأسرع ما تقدر قبل انتهاء الوقت. كل ضغطة بتزيد نقاطك!", options: [], answer: 0, seconds: 10, note: "كل ضغطة تمنحك 5 نقاط، حتى سقف 100.", kind: "tap-count" },
  { category: "ترتيب", title: "رتّب من الأصغر للأكبر", prompt: "رتّب الكواكب حسب بعدها عن الشمس، من الأقرب إلى الأبعد.", options: ["الأرض", "عطارد", "المريخ", "الزهرة"], answer: 0, seconds: 20, note: "الترتيب: عطارد، الزهرة، الأرض، المريخ.", kind: "sorting", memorySequence: ["عطارد", "الزهرة", "الأرض", "المريخ"] },
  { category: "تقدير", title: "قريب ولا بعيد؟", prompt: "قدّر عدد أيام السنة الكبيسة باستخدام شريط الأرقام.", options: [], answer: 0, seconds: 15, note: "السنة الكبيسة فيها 366 يوماً.", kind: "estimation", targetNumber: 366, minValue: 300, maxValue: 400 },
  { category: "كتابة", title: "جاوب من راسك", prompt: "اكتب ناتج 17 × 6 بدون خيارات وبدون آلة حاسبة.", options: ["102"], answer: 0, seconds: 15, note: "17 × 6 = 102.", kind: "typing" },
  { category: "معلومات عامة", title: "تسخين سريع", prompt: "أي كوكب يُعرف بالكوكب الأحمر؟", options: ["الزهرة", "المريخ", "زحل", "عطارد"], answer: 1, seconds: 15, note: "المريخ يبدو أحمر بسبب أكاسيد الحديد على سطحه." },
  { category: "منطق", title: "فكّر فيها", prompt: "معك 3 تفاحات، أخذتَ منها 2. كم تفاحة أصبحت معك؟", options: ["1", "2", "3", "5"], answer: 1, seconds: 15, note: "أخذت تفاحتين، إذن معك تفاحتان." },
  { category: "ملاحظة", title: "عين الصقر", prompt: "أي رمز مختلف عن البقية؟", options: ["🔵", "🔵", "🟣", "🔵"], answer: 2, seconds: 12, note: "الدائرة البنفسجية هي المختلفة." },
  { category: "جغرافيا", title: "وين موقعها؟", prompt: "في أي قارة تقع دولة البرازيل؟", options: ["آسيا", "أفريقيا", "أوروبا", "أمريكا الجنوبية"], answer: 3, seconds: 15, note: "البرازيل أكبر دولة في أمريكا الجنوبية." },
  { category: "حساب", title: "بدون آلة حاسبة", prompt: "كم يساوي 12 × 3؟", options: ["30", "36", "32", "42"], answer: 1, seconds: 12, note: "12 × 3 = 36." },
  { category: "ذاكرة", title: "ركّز شوي", prompt: "أي كلمة كانت ضمن القائمة؟ قمر – باب – بحر – مفتاح", options: ["شمس", "مفتاح", "جبل", "كتاب"], answer: 1, seconds: 15, note: "الكلمة الموجودة هي مفتاح." },
  { category: "معلومات عامة", title: "معلومة على السريع", prompt: "كم عدد أضلاع الشكل السداسي؟", options: ["5", "6", "7", "8"], answer: 1, seconds: 12, note: "السداسي له ستة أضلاع." },
  { category: "ألغاز", title: "لغز صغير", prompt: "شيء كلما أخذت منه كبر، ما هو؟", options: ["العمر", "الحفرة", "الظل", "الصوت"], answer: 1, seconds: 18, note: "كلما أخذت من الحفرة تراباً أصبحت أكبر." },
  { category: "سرعة", title: "اختيار سريع", prompt: "أي رقم هو الأكبر؟", options: ["0.8", "0.08", "0.88", "0.808"], answer: 2, seconds: 10, note: "0.88 هو الأكبر." },
  { category: "معلومات عامة", title: "عاصمة اليابان", prompt: "ما عاصمة اليابان؟", options: ["سيول", "بكين", "طوكيو", "بانكوك"], answer: 2, seconds: 15, note: "طوكيو هي عاصمة اليابان." },
  { category: "علوم", title: "مختبر TWIST", prompt: "أي غاز تمتصه النباتات من الهواء؟", options: ["الأكسجين", "ثاني أكسيد الكربون", "الهيليوم", "النيتروجين"], answer: 1, seconds: 16, note: "تستخدم النباتات ثاني أكسيد الكربون في البناء الضوئي." },
  { category: "جغرافيا", title: "على الخريطة", prompt: "أي من هذه الدول تقع في قارة أفريقيا؟", options: ["تونس", "النرويج", "اليابان", "كندا"], answer: 0, seconds: 15, note: "تونس تقع في شمال أفريقيا." },
  { category: "حساب", title: "احسبها بسرعة", prompt: "إذا كان معك 50 ديناراً ودفعت 17، كم يتبقى؟", options: ["23", "33", "37", "43"], answer: 1, seconds: 12, note: "50 ناقص 17 يساوي 33." },
  { category: "ألغاز", title: "لغز الوقت", prompt: "كم شهر في السنة يحتوي على 28 يوماً؟", options: ["شهر واحد", "شهران", "6 أشهر", "كل الشهور"], answer: 3, seconds: 15, note: "كل شهور السنة فيها 28 يوماً على الأقل." },
  { category: "معلومات عامة", title: "من عالم الحيوان", prompt: "ما أسرع حيوان بري؟", options: ["الأسد", "الفهد", "الحصان", "الغزال"], answer: 1, seconds: 14, note: "الفهد هو أسرع حيوان بري." },
  { category: "ملاحظة", title: "لا تستعجل", prompt: "أي كلمة مكتوبة بشكل مختلف؟", options: ["مفاجأة", "مفاجأة", "مفاجاه", "مفاجأة"], answer: 2, seconds: 12, note: "الخيار الثالث ينتهي بألف من دون همزة." },
  { category: "علوم", title: "سؤال فضائي", prompt: "ما النجم الأقرب إلى الأرض؟", options: ["الشمس", "الشعرى اليمانية", "سيريوس", "النجم القطبي"], answer: 0, seconds: 14, note: "الشمس هي أقرب نجم إلى الأرض." },
  { category: "جغرافيا", title: "محيطات العالم", prompt: "ما أكبر محيط على كوكب الأرض؟", options: ["الأطلسي", "الهندي", "الهادئ", "المتجمد الشمالي"], answer: 2, seconds: 14, note: "المحيط الهادئ هو الأكبر مساحة." },
  { category: "منطق", title: "انتبه للصياغة", prompt: "في سباق، تجاوزت الشخص الذي في المركز الثاني. بأي مركز أصبحت؟", options: ["الأول", "الثاني", "الثالث", "الرابع"], answer: 1, seconds: 15, note: "أخذت مكان صاحب المركز الثاني، فأصبحت ثانياً." },
  { category: "حساب", title: "آخر عملية", prompt: "كم يساوي نصف 80 زائد 10؟", options: ["40", "45", "50", "60"], answer: 2, seconds: 12, note: "نصف 80 هو 40، زائد 10 يساوي 50." },
  { category: "علوم", title: "درجة الغليان", prompt: "عند مستوى سطح البحر، عند أي درجة مئوية يغلي الماء تقريباً؟", options: ["50", "80", "100", "120"], answer: 2, seconds: 13, note: "يغلي الماء عند 100 درجة مئوية تقريباً عند ضغط جوي واحد." },
  { category: "حيوانات", title: "عملاق البحار", prompt: "ما أكبر حيوان معروف على كوكب الأرض؟", options: ["الفيل الأفريقي", "الحوت الأزرق", "القرش الأبيض", "الزرافة"], answer: 1, seconds: 14, note: "الحوت الأزرق هو أكبر حيوان معروف." },
  { category: "لغة عربية", title: "جمع كلمة", prompt: "ما جمع كلمة (كتاب)؟", options: ["كتابات", "كاتبون", "كتب", "مكتبات"], answer: 2, seconds: 12, note: "جمع كتاب هو كتب." },
  { category: "تقنية", title: "عقل الكمبيوتر", prompt: "أي قطعة تُعرف غالباً بأنها عقل الحاسوب؟", options: ["الشاشة", "المعالج", "الفأرة", "السماعة"], answer: 1, seconds: 14, note: "المعالج CPU ينفذ التعليمات والعمليات الأساسية." },
  { category: "جغرافيا", title: "قارات العالم", prompt: "كم عدد قارات العالم وفق التصنيف الشائع؟", options: ["5", "6", "7", "8"], answer: 2, seconds: 12, note: "التصنيف الشائع يقسم العالم إلى سبع قارات." },
  { category: "حساب", title: "جدول الضرب", prompt: "كم يساوي 9 × 7؟", options: ["56", "63", "72", "79"], answer: 1, seconds: 10, note: "9 × 7 = 63." },
  { category: "علوم", title: "الكوكب الأحمر", prompt: "ما اسم أقرب كوكب إلى الشمس؟", options: ["الأرض", "الزهرة", "عطارد", "المريخ"], answer: 2, seconds: 14, note: "عطارد هو أقرب كواكب المجموعة الشمسية إلى الشمس." },
  { category: "تاريخ", title: "رحلة القمر", prompt: "في أي سنة هبط الإنسان على سطح القمر لأول مرة؟", options: ["1959", "1969", "1979", "1989"], answer: 1, seconds: 16, note: "كانت مهمة أبولو 11 عام 1969." },
  { category: "لغة عربية", title: "عكس الكلمة", prompt: "ما عكس كلمة (شجاع)؟", options: ["قوي", "جبان", "كريم", "سريع"], answer: 1, seconds: 12, note: "عكس شجاع هو جبان." },
  { category: "حيوانات", title: "قلب الأخطبوط", prompt: "كم قلباً لدى الأخطبوط؟", options: ["قلب واحد", "قلبان", "ثلاثة قلوب", "أربعة قلوب"], answer: 2, seconds: 14, note: "للأخطبوط ثلاثة قلوب." },
  { category: "رياضة", title: "وقت المباراة", prompt: "كم دقيقة زمن اللعب الأصلي في مباراة كرة القدم؟", options: ["60", "70", "80", "90"], answer: 3, seconds: 13, note: "الوقت الأصلي 90 دقيقة مقسمة إلى شوطين." },
  { category: "جغرافيا", title: "عاصمة الأردن", prompt: "ما عاصمة المملكة الأردنية الهاشمية؟", options: ["إربد", "العقبة", "عمّان", "السلط"], answer: 2, seconds: 10, note: "عمّان هي عاصمة الأردن." },
  { category: "علوم", title: "ألوان قوس قزح", prompt: "كم لوناً يُذكر تقليدياً في قوس قزح؟", options: ["5", "6", "7", "8"], answer: 2, seconds: 12, note: "الألوان التقليدية السبعة هي الأحمر والبرتقالي والأصفر والأخضر والأزرق والنيلي والبنفسجي." },
  { category: "تقنية", title: "اختصار مشهور", prompt: "ماذا تعني WWW في عناوين المواقع؟", options: ["World Wide Web", "Web World Window", "Wide Web Wire", "World Web Work"], answer: 0, seconds: 16, note: "WWW اختصار World Wide Web." },
  { category: "ألغاز", title: "شيء لا يتوقف", prompt: "ما الشيء الذي يمشي بلا قدمين؟", options: ["الساعة", "الكتاب", "الكرسي", "الحجر"], answer: 0, seconds: 14, note: "الساعة تمشي أي تعمل وتتحرك عقاربها بلا قدمين." },
  { category: "حساب", title: "نصف العدد", prompt: "ما نصف العدد 146؟", options: ["63", "73", "83", "76"], answer: 1, seconds: 12, note: "146 ÷ 2 = 73." },
  { category: "جغرافيا", title: "المحيط الأكبر", prompt: "أي محيط يفصل بين أفريقيا وأستراليا؟", options: ["الأطلسي", "الهادئ", "الهندي", "المتجمد الجنوبي"], answer: 2, seconds: 16, note: "المحيط الهندي يقع بين أفريقيا وآسيا وأستراليا." },
  { category: "لغة عربية", title: "مرادف سريع", prompt: "أي كلمة أقرب معنى لكلمة (سريع)؟", options: ["بطيء", "خاطف", "ثقيل", "هادئ"], answer: 1, seconds: 12, note: "خاطف من الكلمات القريبة لمعنى سريع بحسب السياق." },
  { category: "علوم", title: "حالة المادة", prompt: "ما الحالة التي يكون فيها الماء على شكل بخار؟", options: ["صلبة", "سائلة", "غازية", "معدنية"], answer: 2, seconds: 12, note: "بخار الماء هو الحالة الغازية للماء." },
  { category: "معلومات عامة", title: "لغة البرازيل", prompt: "ما اللغة الرسمية في البرازيل؟", options: ["الإسبانية", "البرتغالية", "الفرنسية", "الإنجليزية"], answer: 1, seconds: 14, note: "اللغة الرسمية في البرازيل هي البرتغالية." },
  { category: "منطق", title: "ترتيب بسيط", prompt: "إذا كان اليوم الثلاثاء، فما اليوم بعد يومين؟", options: ["الأربعاء", "الخميس", "الجمعة", "السبت"], answer: 1, seconds: 12, note: "بعد الثلاثاء بيومين يأتي الخميس." },
  { category: "ذاكرة", title: "شفرة الصندوق", prompt: "احفظ الرموز الأربعة، ثم أعدها بنفس الترتيب قبل إغلاق الصندوق.", options: ["🗝️", "🧲", "🪙", "🧪"], answer: 0, seconds: 20, note: "كل رمز بمكانه الصحيح يزيد نقاطك.", kind: "memory", memorySequence: ["🗝️", "🧲", "🪙", "🧪"] },
  { category: "ذاكرة", title: "ألوان الإنذار", prompt: "راقب تسلسل الألوان ثم أعد بناءه من ذاكرتك.", options: ["🟦", "🟨", "🟥", "🟩"], answer: 0, seconds: 20, note: "الدقة أهم من السرعة هنا.", kind: "memory", memorySequence: ["🟦", "🟨", "🟥", "🟩"] },
  { category: "ترتيب", title: "رتّب خطة الهروب", prompt: "رتّب الخطوات منطقياً قبل انتهاء الوقت.", options: ["افتح الباب", "ابحث عن المفتاح", "ادخل الغرفة", "خذ المفتاح"], answer: 0, seconds: 20, note: "رتّب الخطوات لتصل للمفتاح.", kind: "sorting", memorySequence: ["ابحث عن المفتاح", "خذ المفتاح", "افتح الباب", "ادخل الغرفة"] },
  { category: "ترتيب", title: "ترتيب الفوضى", prompt: "رتّب الأرقام من الأصغر للأكبر قبل انتهاء الوقت.", options: ["42", "7", "19", "31"], answer: 0, seconds: 18, note: "الترتيب الصحيح: 7، 19، 31، 42.", kind: "sorting", memorySequence: ["7", "19", "31", "42"] },
  { category: "تقدير", title: "تقدير خاطف", prompt: "قدّر عدد الثواني في دقيقة ونصف.", options: [], answer: 0, seconds: 15, note: "90 ثانية.", kind: "estimation", targetNumber: 90, minValue: 30, maxValue: 150 },
  { category: "كتابة", title: "كلمة السر", prompt: "اكتب كلمة (مفاجأة) بشكل صحيح قبل انتهاء الوقت.", options: ["مفاجأة"], answer: 0, seconds: 15, note: "الكتابة الصحيحة: مفاجأة.", kind: "typing" },
  { category: "رد فعل", title: "لا تنخدع", prompt: "انتظر تحوّل اللوحة للأخضر واضغط فوراً، لا تستعجل!", options: [], answer: 0, seconds: 15, note: "كلما كان رد فعلك أسرع زادت نقاطك.", kind: "reaction" },
  { category: "سرعة", title: "اجمع أكبر عدد", prompt: "اضغط أكبر عدد ممكن من المرات خلال عشر ثوانٍ.", options: [], answer: 0, seconds: 10, note: "كل ضغطة صحيحة تضيف نقاطاً.", kind: "tap-count" },

  { category: "ذاكرة", title: "خزنة بست خانات", prompt: "احفظ الرموز الستة بالترتيب. عند اختفائها أعد بناء الشفرة كاملة.", options: ["🧿", "🪙", "🧩", "🦊", "🔑", "🛸"], answer: 0, seconds: 23, note: "كل خانة صحيحة بمكانها تمنحك جزءاً من النقاط.", kind: "memory", memorySequence: ["🧿", "🪙", "🧩", "🦊", "🔑", "🛸"] },
  { category: "ذاكرة", title: "إشارة الطوارئ", prompt: "راقب تسلسل الإشارات الخمس ثم أعده دون أخطاء.", options: ["🟥", "🟦", "🟨", "🟩", "🟪"], answer: 0, seconds: 21, note: "الترتيب أهم من السرعة.", kind: "memory", memorySequence: ["🟥", "🟦", "🟨", "🟩", "🟪"] },
  { category: "ذاكرة", title: "شنطة المسافر", prompt: "تذكّر الأشياء الخمسة التي ظهرت، ثم أعد ترتيبها.", options: ["🧢", "📷", "🧴", "🕶️", "🧳"], answer: 0, seconds: 21, note: "كم غرضاً تذكرت في مكانه الصحيح؟", kind: "memory", memorySequence: ["🧢", "📷", "🧴", "🕶️", "🧳"] },
  { category: "ذاكرة", title: "شفرة الوحش", prompt: "احفظ الشفرة الغريبة ذات الرموز الخمسة ثم أعدها.", options: ["🐙", "🍕", "🚁", "🎩", "🦖"], answer: 0, seconds: 21, note: "كل موقع صحيح يرفع نتيجتك.", kind: "memory", memorySequence: ["🐙", "🍕", "🚁", "🎩", "🦖"] },
  { category: "ترتيب", title: "رتّب يوم الفوضى", prompt: "رتّب الأحداث من أول اليوم إلى آخره: النوم، الفطور، الاستيقاظ، العشاء، الغداء.", options: ["النوم", "الفطور", "الاستيقاظ", "العشاء", "الغداء"], answer: 0, seconds: 22, note: "الترتيب المنطقي: الاستيقاظ، الفطور، الغداء، العشاء، النوم.", kind: "sorting", memorySequence: ["الاستيقاظ", "الفطور", "الغداء", "العشاء", "النوم"] },
  { category: "ترتيب", title: "سباق الأرقام", prompt: "رتّب الأرقام من الأصغر إلى الأكبر قبل انتهاء الوقت.", options: ["108", "9", "54", "27", "81"], answer: 0, seconds: 18, note: "الترتيب الصحيح: 9، 27، 54، 81، 108.", kind: "sorting", memorySequence: ["9", "27", "54", "81", "108"] },
  { category: "ترتيب", title: "من المطبخ للطاولة", prompt: "رتّب الخطوات المنطقية لتحضير الشاي.", options: ["صب الماء بالكوب", "اغلِ الماء", "ضع كيس الشاي", "أضف الماء الساخن", "أخرج الكيس"], answer: 0, seconds: 20, note: "ابدأ بالغلي، ثم ضع الكيس، أضف الماء، انتظر ثم أخرج الكيس وصبّه.", kind: "sorting", memorySequence: ["اغلِ الماء", "ضع كيس الشاي", "أضف الماء الساخن", "أخرج الكيس", "صب الماء بالكوب"] },
  { category: "كتابة", title: "الجواب بدون لف", prompt: "اكتب ناتج 125 + 275 - 80. بدون آلة حاسبة!", options: ["320"], answer: 0, seconds: 13, note: "125 + 275 = 400، ناقص 80 = 320.", kind: "typing" },
  { category: "كتابة", title: "كمّل النمط", prompt: "اكتب الرقم الناقص: 3، 6، 12، 24، ؟", options: ["48"], answer: 0, seconds: 12, note: "كل رقم يساوي ضعف السابق: 48.", kind: "typing" },
  { category: "كتابة", title: "فك الشيفرة", prompt: "اكتب عكس كلمة (مقلوب) بسرعة.", options: ["بولقم"], answer: 0, seconds: 12, note: "عكس ترتيب حروف مقلوب هو بوبقم.", kind: "typing" },
  { category: "كتابة", title: "حساب تحت الضغط", prompt: "معك 7 صناديق، بكل صندوق 8 كرات. كم كرة عندك؟ اكتب الرقم فقط.", options: ["56"], answer: 0, seconds: 11, note: "7 × 8 = 56.", kind: "typing" },
  { category: "تقدير", title: "كم ثانية؟", prompt: "قدّر عدد الثواني في 3 دقائق ونصف.", options: [], answer: 0, seconds: 14, note: "210 ثوانٍ. كلما اقتربت زادت نقاطك.", kind: "estimation", targetNumber: 210, minValue: 120, maxValue: 300 },
  { category: "تقدير", title: "كم خطوة؟", prompt: "قدّر عدد الأيام في 18 أسبوعاً.", options: [], answer: 0, seconds: 14, note: "18 × 7 = 126 يوماً.", kind: "estimation", targetNumber: 126, minValue: 70, maxValue: 190 },
  { category: "تقدير", title: "وزن خيالي", prompt: "قدّر وزن لتر ماء واحد بالغرام.", options: [], answer: 0, seconds: 14, note: "لتر الماء يزن تقريباً 1000 غرام.", kind: "estimation", targetNumber: 1000, minValue: 500, maxValue: 1500 },
  { category: "سرعة", title: "إبهام خارق", prompt: "عندك 8 ثوانٍ. اجمع أكبر عدد من الضغطات المتتالية!", options: [], answer: 0, seconds: 8, note: "كل ضغطة تمنحك 5 نقاط، حتى سقف 100.", kind: "tap-count" },
  { category: "سرعة", title: "لا توقف!", prompt: "اضغط بأقصى سرعة لمدة 12 ثانية. لا تضيّع ولا لحظة.", options: [], answer: 0, seconds: 12, note: "كل ضغطة تمنحك 5 نقاط، حتى سقف 100.", kind: "tap-count" },
  { category: "رد فعل", title: "فخ الاستعجال", prompt: "لا تضغط إلا عندما تظهر الإشارة الخضراء. ضغطة مبكرة تعني صفراً!", options: [], answer: 0, seconds: 15, note: "الهدوء أولاً، ثم السرعة. أفضل زمن استجابة يكسب أعلى نقاط.", kind: "reaction" },
  { category: "رد فعل", title: "تحدي الأعصاب", prompt: "انتظر الإشارة المفاجئة. لا تخلي الحماس يوقعك بالفخ!", options: [], answer: 0, seconds: 15, note: "لا تضغط قبل ظهور الأخضر.", kind: "reaction" },
  { category: "ألغاز", title: "لغز المصعد", prompt: "رجل قصير يسكن بالطابق العاشر، ينزل بالمصعد للأرضي، لكنه عند العودة يصعد للسابع ويكمل درجاً إلا إذا كان معه مظلة. لماذا؟", options: ["المصعد يتعطل", "لا يصل لزر العاشر ويستخدم المظلة للضغط", "يحب الرياضة", "الدرج أسرع"], answer: 1, seconds: 25, note: "المظلة تساعده على الوصول إلى زر الطابق العاشر." },
  { category: "منطق", title: "ثلاث مفاتيح", prompt: "خارج غرفة مغلقة 3 مفاتيح، وداخلها مصباح واحد. تستطيع دخول الغرفة مرة واحدة. كيف تعرف مفتاح المصباح؟", options: ["أشغّل الأول وأدخل", "أشغّل الأول قليلاً ثم أطفئه وأشغّل الثاني", "أشغّل الثلاثة", "مستحيل"], answer: 1, seconds: 22, note: "حرارة المصباح تميز المفتاح الأول، والضوء يميز الثاني." },
  { category: "ملاحظة", title: "كم حرف؟", prompt: "كم مرة يظهر حرف الميم في الجملة: ماما معها موز ومشمش؟", options: ["4", "5", "6", "7"], answer: 2, seconds: 18, note: "عدد مرات ظهور حرف الميم هو 6." },
  { category: "رياضيات", title: "نصف ونصف", prompt: "نصف النصف من العدد 200 يساوي؟", options: ["25", "50", "75", "100"], answer: 1, seconds: 12, note: "نصف 200 هو 100 ونصفه 50." },
  { category: "جغرافيا", title: "دولة بلا بحر", prompt: "أي دولة من هذه الدول لا تملك منفذاً بحرياً؟", options: ["لبنان", "الأردن", "سويسرا", "المغرب"], answer: 2, seconds: 15, note: "سويسرا دولة حبيسة لا تطل على البحر." },
  { category: "علوم", title: "الصوت والفضاء", prompt: "لماذا لا نسمع الانفجارات في الفضاء مباشرة؟", options: ["لأن الفضاء مظلم", "لعدم وجود وسط ينقل الصوت", "لأن الصوت بطيء", "لأن النجوم بعيدة فقط"], answer: 1, seconds: 16, note: "الصوت يحتاج وسطاً مادياً لينتقل." },
  { category: "لغة", title: "كلمة معكوسة", prompt: "أي كلمة تبقى كما هي عند قراءتها من اليمين واليسار؟", options: ["باب", "قلم", "كتاب", "شمس"], answer: 0, seconds: 13, note: "باب تُقرأ بالطريقة نفسها من الاتجاهين." },
  { category: "حيوانات", title: "بصمة غريبة", prompt: "أي حيوان يمتلك بصمات أصابع تشبه بصمات الإنسان؟", options: ["الكوالا", "الأسد", "السلحفاة", "الدلفين"], answer: 0, seconds: 16, note: "بصمات الكوالا متشابهة بشكل لافت مع بصمات البشر." },
  { category: "تقنية", title: "وضع الطيران", prompt: "ما الهدف الأساسي من وضع الطيران في الهاتف؟", options: ["تسريع الشحن", "إيقاف الاتصالات اللاسلكية الخلوية", "تنظيف الذاكرة", "زيادة سطوع الشاشة"], answer: 1, seconds: 13, note: "وضع الطيران يعطل الاتصالات اللاسلكية التي قد تتداخل مع أنظمة الطائرة." },
  { category: "ألغاز", title: "شيء يخصك", prompt: "ما الشيء الذي يخصك لكن الناس يستخدمونه أكثر منك؟", options: ["حذاؤك", "اسمك", "هاتفك", "بيتك"], answer: 1, seconds: 14, note: "اسمك يستخدمه الآخرون عند مناداتك." },
  { category: "رياضة", title: "كرة مستديرة", prompt: "كم لاعباً يبدأ المباراة داخل الملعب من فريق واحد في كرة القدم؟", options: ["9", "10", "11", "12"], answer: 2, seconds: 12, note: "يبدأ كل فريق بـ11 لاعباً." },
  { category: "علوم", title: "معدن سائل", prompt: "أي معدن يكون سائلاً في درجة حرارة الغرفة العادية؟", options: ["الحديد", "الزئبق", "النحاس", "الألمنيوم"], answer: 1, seconds: 15, note: "الزئبق معدن سائل في الظروف العادية." },
  { category: "معلومات عامة", title: "لغة الأرقام", prompt: "ما الرقم الذي لا يظهر في الأرقام الرومانية الأساسية؟", options: ["0", "1", "5", "10"], answer: 0, seconds: 14, note: "النظام الروماني التقليدي لا يحتوي على رمز للصفر." },
  { category: "منطق", title: "سباق السلحفاة", prompt: "حلزون في بئر عمقه 10 أمتار، يصعد 3 أمتار نهاراً وينزلق مترين ليلاً. متى يخرج؟", options: ["5 أيام", "8 أيام", "9 أيام", "10 أيام"], answer: 2, seconds: 20, note: "بعد 8 ليالٍ يكون عند 8 أمتار، ويخرج في اليوم التاسع قبل الانزلاق." },
  { category: "جغرافيا", title: "أعلى قمة", prompt: "ما أعلى جبل فوق مستوى سطح البحر؟", options: ["K2", "إيفرست", "كليمنجارو", "مون بلان"], answer: 1, seconds: 13, note: "قمة إيفرست هي الأعلى فوق مستوى سطح البحر." },
  { category: "لغة عربية", title: "مثنى سريع", prompt: "ما مثنى كلمة (قلم)؟", options: ["قلمين", "قلام", "أقلام", "قلمات"], answer: 0, seconds: 12, note: "مثنى قلم: قلمان في الرفع وقلمين في النصب والجر." },
  { category: "حساب", title: "خصم ذكي", prompt: "سعر غرض 80 ديناراً وعليه خصم 25%. كم يصبح سعره؟", options: ["55", "60", "65", "70"], answer: 1, seconds: 15, note: "ربع 80 يساوي 20، والسعر بعد الخصم 60." },
  { category: "علوم", title: "كوكب اليوم الطويل", prompt: "أي كوكب يومه أطول من سنته؟", options: ["المريخ", "الزهرة", "المشتري", "نبتون"], answer: 1, seconds: 18, note: "دوران الزهرة حول محوره أبطأ من دورانه حول الشمس." },
  { category: "ملاحظة", title: "عدّ المربعات", prompt: "كم ضلعاً لمربعين منفصلين؟", options: ["4", "6", "8", "10"], answer: 2, seconds: 10, note: "لكل مربع أربعة أضلاع، والمجموع ثمانية." },
  { category: "معلومات عامة", title: "أول حاسوب", prompt: "أي وحدة تُستخدم لقياس سعة تخزين البيانات؟", options: ["واط", "بايت", "فولت", "هرتز"], answer: 1, seconds: 12, note: "البايت ومضاعفاته وحدات قياس تخزين البيانات." },
  { category: "ألغاز", title: "يمشي ويقف", prompt: "ما الشيء الذي له أسنان ولا يعض؟", options: ["المشط", "التمساح", "المنشار", "الذئب"], answer: 0, seconds: 12, note: "المشط له أسنان لكنه لا يعض." },
  { category: "جغرافيا", title: "بلاد الشمس", prompt: "أي دولة تُعرف بلقب بلاد الشمس المشرقة؟", options: ["الصين", "اليابان", "كوريا", "تايلاند"], answer: 1, seconds: 13, note: "اليابان تُعرف ببلاد الشمس المشرقة." },
  { category: "علوم", title: "قلب الأرض", prompt: "ما الطبقة الخارجية الصلبة التي نعيش عليها؟", options: ["اللب الداخلي", "اللب الخارجي", "القشرة", "الوشاح السفلي"], answer: 2, seconds: 15, note: "نعيش على القشرة الأرضية." },
  { category: "حيوانات", title: "نوم غريب", prompt: "أي حيوان يستطيع النوم واقفاً؟", options: ["الحصان", "الأرنب", "البطريق فقط", "الأخطبوط"], answer: 0, seconds: 13, note: "الخيول تستطيع الراحة والنوم واقفة." },
  { category: "تقنية", title: "امتداد الصور", prompt: "أي امتداد شائع لملفات الصور يدعم الشفافية؟", options: [".mp3", ".png", ".txt", ".zip"], answer: 1, seconds: 12, note: "PNG يدعم قناة ألفا للشفافية." },
  { category: "منطق", title: "عمر الأب", prompt: "أب عمره 40 سنة وابنه 10 سنوات. بعد كم سنة يصبح عمر الأب ضعف عمر الابن؟", options: ["10", "15", "20", "25"], answer: 2, seconds: 18, note: "بعد 20 سنة: الأب 60 والابن 30." },
  { category: "رياضيات", title: "ثلاثة أرقام", prompt: "ما العدد التالي في النمط: 2، 4، 8، 16، ؟", options: ["18", "24", "30", "32"], answer: 3, seconds: 12, note: "كل عدد يساوي ضعف السابق." },
  { category: "معلومات عامة", title: "مادة شفافة", prompt: "أي مادة طبيعية تُستخدم في صناعة الزجاج؟", options: ["الرمل الغني بالسيليكا", "الملح", "الفحم", "القطن"], answer: 0, seconds: 14, note: "السيليكا الموجودة في الرمل هي المادة الأساسية في معظم أنواع الزجاج." },
  { category: "لغة", title: "جمع غير متوقع", prompt: "ما جمع كلمة (امرأة)؟", options: ["امرأتان", "نساء", "أمورات", "امرؤون"], answer: 1, seconds: 12, note: "من جموع امرأة: نساء." },
  { category: "علوم", title: "طاقة الشمس", prompt: "ما مصدر الطاقة الأساسي للشمس؟", options: ["احتراق الفحم", "الاندماج النووي", "البطاريات", "الاحتكاك"], answer: 1, seconds: 16, note: "تنتج الشمس الطاقة من اندماج نوى الهيدروجين." },
];

export type TwistRule = { id: string; title: string; description: string; type: "double" | "ban-first" | "no-timer" };

const twistRules: TwistRule[] = [
  { id: "double", title: "دبل النقاط!", description: "هذا التحدي بنقاط مضاعفة. ممكن توصل إلى 280 نقطة!", type: "double" },
  { id: "ban-first", title: "الخيار الأول ممنوع!", description: "الخيار الأول خارج اللعبة. اختَر من الخيارات الباقية.", type: "ban-first" },
  { id: "no-timer", title: "الوقت إلك!", description: "هذا التحدي بدون مؤقّت. فكّر براحتك.", type: "no-timer" }
];

type Result = {
  correct: boolean;
  points: number;
  choice: number;
  challenge: Challenge;
  detail?: string;
};


function distanceInKm(a: MapPoint, b: MapPoint): number {
  const radians = (degrees: number) => degrees * Math.PI / 180;
  const dLat = radians(b.lat - a.lat);
  const dLng = radians(b.lng - a.lng);
  const lat1 = radians(a.lat);
  const lat2 = radians(b.lat);
  const haversine = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

function pointsForMapDistance(distance: number): number {
  if (distance <= 20) return 100;
  if (distance <= 80) return 95;
  if (distance <= 200) return 85;
  if (distance <= 500) return 70;
  if (distance <= 1000) return 55;
  if (distance <= 2000) return 35;
  if (distance <= 4000) return 20;
  return 5;
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function loadApprovedChallenges(): Challenge[] {
  try {
    const saved = JSON.parse(localStorage.getItem("twist-approved-challenges") || "[]");
    return Array.isArray(saved) ? saved.filter((item) => item && typeof item.title === "string" && Array.isArray(item.options) && item.options.length === 4 && Number.isInteger(item.answer) && item.answer >= 0 && item.answer < 4) as Challenge[] : [];
  } catch {
    return [];
  }
}

function createRound(count = 10): Challenge[] {
  const custom = loadApprovedChallenges();
  const unique = [...challengeBank, ...custom].filter((item, index, items) => items.findIndex((candidate) => candidate.title === item.title && candidate.prompt === item.prompt) === index);
  let recentTitles: string[] = [];
  try {
    const saved = JSON.parse(localStorage.getItem("twist-recent-challenges") || "[]");
    if (Array.isArray(saved)) recentTitles = saved.filter((value): value is string => typeof value === "string");
  } catch { /* storage may be unavailable */ }
  const unseen = unique.filter((item) => !recentTitles.includes(item.title));
  const available = unseen.length >= count ? unseen : unique;
  // The match should feel like a party-game sampler, not a quiz with occasional gimmicks.
  const mechanics = shuffle(available.filter((item) => Boolean(item.kind)));
  const brainBreaks = shuffle(available.filter((item) => !item.kind)).slice(0, Math.max(2, Math.floor(count * 0.3)));
  const pool = shuffle([...mechanics, ...brainBreaks]);
  const picked: Challenge[] = [];
  // Guarantee several non-quiz mechanics in every round instead of relying on pure luck.
  const mechanicKinds = shuffle([...new Set(pool.map((item) => item.kind).filter((kind): kind is NonNullable<Challenge["kind"]> => Boolean(kind)))]);
  const featured = mechanicKinds.slice(0, Math.min(count === 5 ? 3 : count === 10 ? 5 : 6, mechanicKinds.length))
    .map((kind) => shuffle(pool.filter((item) => item.kind === kind))[0])
    .filter((item): item is Challenge => Boolean(item));
  while (picked.length < count && pool.length > 0) {
    const previousCategory = picked[picked.length - 1]?.category;
    let index = -1;
    if (picked.length < featured.length) {
      const nextFeatured = featured.find((item) => pool.some((candidate) => candidate.title === item.title && candidate.prompt === item.prompt) && item.category !== previousCategory);
      if (nextFeatured) index = pool.findIndex((item) => item.title === nextFeatured.title && item.prompt === nextFeatured.prompt);
    }
    if (index === -1) index = pool.findIndex((item) => item.category !== previousCategory);
    if (index === -1) index = 0;
    const chosen = pool.splice(index, 1)[0];
    if (chosen.kind === "map") {
      picked.push({ ...chosen, options: [] });
    } else if (chosen.kind === "drawing") {
      picked.push({ ...chosen, drawPrompt: shuffle(drawingPrompts)[0] });
    } else if (chosen.kind === "memory") {
      const sequence = shuffle(chosen.memorySequence ?? chosen.options);
      picked.push({ ...chosen, memorySequence: sequence, options: shuffle(sequence), answer: 0 });
    } else if (chosen.kind === "sorting") {
      picked.push({ ...chosen, options: shuffle(chosen.options), answer: 0 });
    } else if (chosen.kind === "tap-count" || chosen.kind === "estimation") {
      picked.push({ ...chosen, options: [], answer: 0 });
    } else {
      const options = shuffle(chosen.options);
      picked.push({ ...chosen, options, answer: options.indexOf(chosen.options[chosen.answer]) });
    }
  }
  return picked;
}


const campaignChapters = [
  { title: "الصحوة", subtitle: "أثبت إنك مش لاعب عادي", detail: "اختبر رد فعلك وذاكرتك تحت الضغط." },
  { title: "منطقة الفوضى", subtitle: "كل شيء يتحرك بسرعة", detail: "رتّب، قدّر، واكتب قبل ما يخلص الوقت." },
  { title: "غرفة الأسرار", subtitle: "التفاصيل الصغيرة بتفرق", detail: "ذاكرة أقوى ومواقف أصعب." },
  { title: "اختبار الأعصاب", subtitle: "لا تستعجل ولا تتردد", detail: "جولات أسرع وهوامش خطأ أقل." },
  { title: "المواجهة الأخيرة", subtitle: "كل مهاراتك في اختبار واحد", detail: "المزيج الأصعب لحسم لقب TWIST." }
];

function createCampaignRound(count = 10, chapter = 0): Challenge[] {
  const pool = shuffle(challengeBank.filter((item) => Boolean(item.kind)));
  if (!pool.length) return createRound(count);
  return Array.from({ length: count }, (_, index) => {
    const source = pool[index % pool.length];
    if (source.kind === "drawing") return { ...source, drawPrompt: shuffle(drawingPrompts)[0], seconds: Math.max(12, source.seconds - chapter) };
    if (source.kind === "memory") {
      const sequence = shuffle(source.memorySequence ?? source.options);
      return { ...source, seconds: Math.max(9, source.seconds - chapter), memorySequence: sequence, options: shuffle(sequence), answer: 0 };
    }
    if (source.kind === "sorting") return { ...source, seconds: Math.max(9, source.seconds - chapter), options: shuffle(source.options), answer: 0 };
    return { ...source, seconds: Math.max(8, source.seconds - chapter) };
  }).sort(() => Math.random() - 0.5);
}

export default function App() {
  const [nickname, setNickname] = useState("");
  const [matchLength, setMatchLength] = useState<5 | 10 | 15>(10);
  const [screen, setScreen] = useState<"home" | "game" | "results" | "rooms" | "studio" | "campaign">("home");
  const [roomResult, setRoomResult] = useState<{ score: number; correct: number } | null>(null);
  const [roomMode, setRoomMode] = useState(false);
  const [campaignMode, setCampaignMode] = useState(false);
  const [campaignChapter, setCampaignChapter] = useState(0);
  const [campaignProgress, setCampaignProgress] = useState<{ unlockedChapter: number; completedChapters: number[] }>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("twist-campaign-progress") || "null");
      return saved && typeof saved.unlockedChapter === "number" && Array.isArray(saved.completedChapters)
        ? { unlockedChapter: Math.max(0, Math.min(4, saved.unlockedChapter)), completedChapters: saved.completedChapters.filter((value: unknown) => Number.isInteger(value) && Number(value) >= 0 && Number(value) <= 4) }
        : { unlockedChapter: 0, completedChapters: [] };
    } catch { return { unlockedChapter: 0, completedChapters: [] }; }
  });
  const [roomPlayers, setRoomPlayers] = useState<RoomPlayer[]>([]);
  const [roundChallenges, setRoundChallenges] = useState<Challenge[]>(() => createRound());
  const [round, setRound] = useState(0);
  const [remaining, setRemaining] = useState(15);
  const [results, setResults] = useState<Result[]>([]);
  const [twistRule, setTwistRule] = useState<TwistRule | null>(null);
  const [twistRound, setTwistRound] = useState(-1);
  const [selected, setSelected] = useState<number | null>(null);
  const [reactionPhase, setReactionPhase] = useState<"idle" | "waiting" | "ready">("idle");
  const [reactionStartedAt, setReactionStartedAt] = useState(0);
  const [memoryVisible, setMemoryVisible] = useState(true);
  const [memoryOrder, setMemoryOrder] = useState<string[]>([]);
  const [typedAnswer, setTypedAnswer] = useState("");
  const [estimateValue, setEstimateValue] = useState(350);
  const [tapCount, setTapCount] = useState(0);
  const drawingCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingActiveRef = useRef(false);
  const lastDrawingPointRef = useRef<{ x: number; y: number } | null>(null);
  const [drawingStrokes, setDrawingStrokes] = useState(0);
  const [mapGuess, setMapGuess] = useState<MapPoint | null>(null);
  const [highScore, setHighScore] = useState(() => {
    try { return Number(localStorage.getItem("twist-high-score") || 0); }
    catch { return 0; }
  });

  const current = roundChallenges[round];
  const total = results.reduce((sum, item) => sum + item.points, 0);
  const maxPossible = roundChallenges.reduce((sum, _challenge, index) => sum + (index === twistRound && twistRule?.type === "double" ? 200 : 100), 0);
  const answered = selected !== null;
  const isReaction = current?.kind === "reaction";
  const isMemory = current?.kind === "memory";
  const isDrawing = current?.kind === "drawing";
  const isTyping = current?.kind === "typing";
  const isSorting = current?.kind === "sorting";
  const isEstimation = current?.kind === "estimation";
  const isTapCount = current?.kind === "tap-count";
  const isMap = current?.kind === "map";
  const isTwistChallenge = round === twistRound && twistRule !== null;
  const isUntimed = isTwistChallenge && twistRule?.type === "no-timer";
  const firstOptionLocked = isTwistChallenge && twistRule?.type === "ban-first";

  useEffect(() => {
    if (screen !== "game") return;
    setTypedAnswer("");
    setEstimateValue(current?.minValue ?? 350);
    setTapCount(0);
    if (isSorting) setMemoryOrder([]);
    setMapGuess(null);
  }, [screen, round]);

  useEffect(() => {
    if (screen !== "game" || answered || isUntimed || isReaction) return;
    const timer = window.setInterval(() => {
      setRemaining((value) => Math.max(0, value - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [screen, round, answered, isUntimed, isReaction]);

  useEffect(() => {
    if (screen !== "game" || remaining !== 0 || answered || isUntimed || isReaction) return;
    if (isMap) {
      if (!mapGuess) {
        setResults((items) => [...items, { correct: false, points: 0, choice: -1, challenge: current, detail: `ما حطّيت دبوس. الموقع الصحيح: ${current.targetName}.` }]);
      } else {
        const distance = distanceInKm(mapGuess, { lat: current.targetLat ?? 0, lng: current.targetLng ?? 0 });
        const basePoints = pointsForMapDistance(distance);
        const points = applyTwistPoints(basePoints);
        setResults((items) => [...items, { correct: distance <= 100, points, choice: 0, challenge: current, detail: `بعدك عن ${current.targetName}: ${Math.round(distance)} كم · تقييم القرب: ${basePoints}/100 نقطة.` }]);
      }
      setSelected(0);
      return;
    }
    if (isTapCount) {
      const points = applyTwistPoints(Math.min(100, tapCount * 5));
      setResults((items) => [...items, { correct: tapCount > 0, points, choice: tapCount, challenge: current, detail: `عدد ضغطاتك: ${tapCount} · حصلت على ${points} نقطة.` }]);
      setSelected(tapCount > 0 ? tapCount : -1);
      return;
    }
    setResults((items) => [...items, { correct: false, points: 0, choice: -1, challenge: current }]);
    setSelected(-1);
  }, [screen, remaining, answered, current, isUntimed, isReaction, isTapCount, isMap, mapGuess, tapCount]);

  useEffect(() => {
    if (screen !== "game" || !isMemory || answered) return;
    setMemoryOrder([]);
    setMemoryVisible(true);
    const timeout = window.setTimeout(() => setMemoryVisible(false), Math.max(2800, (current.memorySequence?.length ?? 4) * 750));
    return () => window.clearTimeout(timeout);
  }, [screen, round, isMemory, answered]);

  useEffect(() => {
    if (screen !== "game" || !isDrawing || answered) return;
    setDrawingStrokes(0);
    const canvas = drawingCanvasRef.current;
    const context = canvas?.getContext("2d");
    if (canvas && context) context.clearRect(0, 0, canvas.width, canvas.height);
  }, [screen, round, isDrawing, answered]);

  useEffect(() => {
    if (screen !== "game" || !isReaction || answered) return;
    setReactionPhase("waiting");
    const delay = window.setTimeout(() => {
      setReactionStartedAt(performance.now());
      setReactionPhase("ready");
    }, 900 + Math.random() * 2100);
    return () => window.clearTimeout(delay);
  }, [screen, round, isReaction, answered]);

  useEffect(() => {
    if (screen !== "game" || !answered) return;
    const timeout = window.setTimeout(() => {
      if (round === roundChallenges.length - 1) {
        setScreen("results");
      } else {
        const nextRound = round + 1;
        setRound(nextRound);
        setRemaining(roundChallenges[nextRound].seconds);
        setSelected(null);
      }
    }, 1200);
    return () => window.clearTimeout(timeout);
  }, [screen, answered, round, roundChallenges]);

  useEffect(() => {
    if (screen !== "results") return;
    setRoomResult({ score: total, correct: results.filter((item) => item.correct).length });
  }, [screen, total, results]);

  useEffect(() => {
    if (screen !== "results" || !campaignMode || total < 500) return;
    setCampaignProgress((previous) => {
      const completedChapters = Array.from(new Set([...previous.completedChapters, campaignChapter]));
      const next = { unlockedChapter: Math.max(previous.unlockedChapter, Math.min(4, campaignChapter + 1)), completedChapters };
      try { localStorage.setItem("twist-campaign-progress", JSON.stringify(next)); } catch { /* storage may be unavailable */ }
      return next;
    });
  }, [screen, campaignMode, campaignChapter, total]);

  useEffect(() => {
    if (screen !== "results" || total <= highScore) return;
    setHighScore(total);
    try { localStorage.setItem("twist-high-score", String(total)); } catch { /* storage may be unavailable */ }
  }, [screen, total, highScore]);

  function makeRoomRound(count = 10): RoomStartPayload {
    const nextChallenges = createRound(count);
    const nextRule = twistRules[Math.floor(Math.random() * twistRules.length)];
    const eligibleRounds = nextChallenges.map((challenge, index) => ({ challenge, index })).filter(({ challenge, index }) => index > 0 && index < nextChallenges.length - 1 && (nextRule.type !== "ban-first" || (!challenge.kind && challenge.answer !== 0)) && (nextRule.type !== "no-timer" || challenge.kind !== "reaction"));
    const selectedTwist = eligibleRounds[Math.floor(Math.random() * eligibleRounds.length)];
    return { challenges: nextChallenges, twistRule: nextRule, twistRound: selectedTwist?.index ?? 4 };
  }


  function startMapGame() {
    const mapChallenges = shuffle(challengeBank.filter((item) => item.kind === "map")).slice(0, 5);
    startGame({
      challenges: mapChallenges,
      twistRule: { id: "map-hunt", title: "صيّاد المواقع", description: "كل ما كان دبوسك أقرب للمكان الحقيقي، نقاطك أعلى. ضربة دقيقة ممكن تقلب النتيجة!", type: "double" },
      twistRound: 4,
    }, "solo");
  }

  function startGame(roomPayload?: RoomStartPayload, mode: "solo" | "room" | "campaign" = roomPayload ? "room" : "solo") {
    const generated = roomPayload ?? (mode === "campaign" ? {
      challenges: createCampaignRound(10, campaignChapter),
      twistRule: { id: "campaign-contract", title: "عقد الرحلة", description: "أنهِ التحديات واجمع أكبر عدد من النقاط.", type: "double" as const },
      twistRound: -1
    } : makeRoomRound(matchLength));
    setRoomMode(mode === "room");
    setCampaignMode(mode === "campaign");
    const nextChallenges = generated.challenges;
    try {
      const previous = JSON.parse(localStorage.getItem("twist-recent-challenges") || "[]");
      const history = Array.isArray(previous) ? previous.filter((value): value is string => typeof value === "string") : [];
      localStorage.setItem("twist-recent-challenges", JSON.stringify([...history, ...nextChallenges.map((item) => item.title)].slice(-35)));
    } catch { /* storage may be unavailable */ }
    setRoundChallenges(nextChallenges);
    setRound(0);
    setResults([]);
    setSelected(null);
    setReactionPhase("idle");
    setReactionStartedAt(0);
    setMemoryVisible(true);
    setMemoryOrder([]);
    setTypedAnswer("");
    setEstimateValue(nextChallenges[0].minValue ?? 350);
    setTapCount(0);
    setDrawingStrokes(0);
    setMapGuess(null);
    setRemaining(nextChallenges[0].seconds);
    setTwistRule(generated.twistRule);
    setTwistRound(generated.twistRound);
    setRoomResult(null);
    setScreen("game");
  }

  function applyTwistPoints(points: number) {
    return isTwistChallenge && twistRule?.type === "double" ? points * 2 : points;
  }

  function chooseOption(index: number) {
    if (isReaction || isTyping || isSorting || isEstimation || isTapCount || answered || remaining === 0 || (firstOptionLocked && index === 0)) return;
    const correct = index === current.answer;
    const timeBonus = correct && !isUntimed ? Math.round((remaining / current.seconds) * 40) : 0;
    const basePoints = correct ? 100 + timeBonus : 0;
    const points = applyTwistPoints(basePoints);
    setResults((items) => [...items, { correct, points, choice: index, challenge: current }]);
    setSelected(index);
  }

  function tapReaction() {
    if (!isReaction || answered) return;
    if (reactionPhase !== "ready") {
      setResults((items) => [...items, { correct: false, points: 0, choice: -1, challenge: current, detail: "ضغطت قبل ظهور الإشارة." }]);
      setSelected(-1);
      return;
    }
    const elapsed = Math.max(0, Math.round(performance.now() - reactionStartedAt));
    const points = applyTwistPoints(elapsed <= 200 ? 100 : elapsed <= 300 ? 90 : elapsed <= 400 ? 80 : elapsed <= 550 ? 70 : elapsed <= 750 ? 60 : 40);
    setResults((items) => [...items, { correct: true, points, choice: 0, challenge: current, detail: `زمن استجابتك: ${elapsed} ملّي ثانية.` }]);
    setSelected(0);
  }

  function chooseMemorySymbol(symbol: string) {
    if (!isMemory || answered || memoryVisible || memoryOrder.includes(symbol) || memoryOrder.length >= (current.memorySequence?.length ?? 4)) return;
    setMemoryOrder((items) => [...items, symbol]);
  }

  function submitMemory() {
    const sequence = current.memorySequence ?? [];
    if (!isMemory || answered || memoryVisible || memoryOrder.length !== sequence.length) return;
    const correctPositions = memoryOrder.reduce((count, symbol, index) => count + (symbol === sequence[index] ? 1 : 0), 0);
    const points = applyTwistPoints(Math.round((correctPositions / sequence.length) * 100));
    const detail = `ترتيبك: ${memoryOrder.join(" ")} · الترتيب الصحيح: ${sequence.join(" ")} · ${correctPositions} من ${sequence.length} بمكانها الصحيح.`;
    setResults((items) => [...items, { correct: correctPositions === sequence.length, points, choice: 0, challenge: current, detail }]);
    setSelected(0);
  }

  function submitTypedAnswer() {
    if (!isTyping || answered || remaining === 0) return;
    const expected = String(current.options[0] ?? "").trim().toLocaleLowerCase();
    const actual = typedAnswer.trim().toLocaleLowerCase();
    const correct = actual === expected;
    const timeBonus = correct && !isUntimed ? Math.round((remaining / current.seconds) * 40) : 0;
    const points = applyTwistPoints(correct ? 70 + timeBonus : 0);
    setResults((items) => [...items, { correct, points, choice: correct ? 0 : -1, challenge: current, detail: `إجابتك: ${typedAnswer.trim() || "بدون إجابة"} · الصحيح: ${current.options[0]}.` }]);
    setSelected(correct ? 0 : -1);
  }

  function chooseSortItem(item: string) {
    if (!isSorting || answered || memoryOrder.includes(item) || memoryOrder.length >= (current.memorySequence?.length ?? 4)) return;
    setMemoryOrder((items) => [...items, item]);
  }

  function submitSorting() {
    if (!isSorting || answered || memoryOrder.length !== (current.memorySequence?.length ?? 4)) return;
    const sequence = current.memorySequence ?? [];
    const correctPositions = memoryOrder.reduce((count, item, index) => count + (item === sequence[index] ? 1 : 0), 0);
    const points = applyTwistPoints(Math.round((correctPositions / sequence.length) * 100));
    const correct = correctPositions === sequence.length;
    setResults((items) => [...items, { correct, points, choice: 0, challenge: current, detail: `ترتيبك: ${memoryOrder.join(" ← ")} · الترتيب الصحيح: ${sequence.join(" ← ")} · ${correctPositions} من ${sequence.length} بمكانها.` }]);
    setSelected(0);
  }

  function submitEstimation() {
    if (!isEstimation || answered || remaining === 0) return;
    const target = current.targetNumber ?? 0;
    const difference = Math.abs(estimateValue - target);
    const range = Math.max(1, (current.maxValue ?? 100) - (current.minValue ?? 0));
    const points = applyTwistPoints(Math.max(0, Math.round(100 * (1 - difference / range))));
    const correct = difference <= 2;
    setResults((items) => [...items, { correct, points, choice: estimateValue, challenge: current, detail: `تقديرك: ${estimateValue} · الرقم الصحيح: ${target} · الفرق: ${difference}.` }]);
    setSelected(estimateValue);
  }


  function submitMapGuess() {
    if (!isMap || answered || remaining === 0 || !mapGuess) return;
    const distance = distanceInKm(mapGuess, { lat: current.targetLat ?? 0, lng: current.targetLng ?? 0 });
    const basePoints = pointsForMapDistance(distance);
    const points = applyTwistPoints(basePoints);
    setResults((items) => [...items, {
      correct: distance <= 100,
      points,
      choice: 0,
      challenge: current,
      detail: `بعدك عن ${current.targetName}: ${Math.round(distance)} كم · تقييم القرب: ${basePoints}/100 نقطة.`,
    }]);
    setSelected(0);
  }

  function tapCountButton() {
    if (!isTapCount || answered || remaining <= 0) return;
    setTapCount((count) => count + 1);
  }

  function drawingPoint(event: React.PointerEvent<HTMLCanvasElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: (event.clientX - rect.left) * (event.currentTarget.width / rect.width), y: (event.clientY - rect.top) * (event.currentTarget.height / rect.height) };
  }

  function startDrawing(event: React.PointerEvent<HTMLCanvasElement>) {
    if (!isDrawing || answered || remaining === 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drawingActiveRef.current = true;
    lastDrawingPointRef.current = drawingPoint(event);
    setDrawingStrokes((count) => count + 1);
  }

  function continueDrawing(event: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawingActiveRef.current || !lastDrawingPointRef.current) return;
    const canvas = event.currentTarget;
    const context = canvas.getContext("2d");
    if (!context) return;
    const point = drawingPoint(event);
    context.beginPath();
    context.moveTo(lastDrawingPointRef.current.x, lastDrawingPointRef.current.y);
    context.lineTo(point.x, point.y);
    context.strokeStyle = "#171717";
    context.lineWidth = 5;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.stroke();
    lastDrawingPointRef.current = point;
  }

  function stopDrawing() {
    drawingActiveRef.current = false;
    lastDrawingPointRef.current = null;
  }

  function clearDrawing() {
    const canvas = drawingCanvasRef.current;
    const context = canvas?.getContext("2d");
    if (canvas && context) context.clearRect(0, 0, canvas.width, canvas.height);
    setDrawingStrokes(0);
  }

  function submitDrawing() {
    if (!isDrawing || answered || drawingStrokes === 0) return;
    const timeBonus = Math.round((remaining / current.seconds) * 40);
    const points = applyTwistPoints(70 + timeBonus);
    setResults((items) => [...items, { correct: true, points, choice: 0, challenge: current, detail: `أكملت الرسم خلال الجولة. ${drawingStrokes} حركة رسم · ${points} نقطة.` }]);
    setSelected(0);
  }

  function startCampaign(chapter: number) {
    if (chapter > campaignProgress.unlockedChapter || chapter < 0 || chapter >= campaignChapters.length) return;
    setCampaignChapter(chapter);
    startGame(undefined, "campaign");
  }

  function backHome() {
    setRoomMode(false);
    setCampaignMode(false);
    setScreen("home");
    setSelected(null);
  }

  if (!current && screen === "game") return <main className="app-shell">جارٍ تجهيز التحديات…</main>;

  return (
    <main className="app-shell">
      <div className="glow glow-one" /><div className="glow glow-two" />
      <header className="topbar">
        <button className="brand-mark" onClick={backHome} aria-label="العودة للرئيسية">T<span>W</span>IST</button>
        <span className="top-tag">{campaignMode ? `الرحلة · ${campaignChapters[campaignChapter]?.title ?? ""}` : "كل جولة مفاجأة"}</span>
      </header>

      {screen === "home" && <section className="hero">
        <div className="home-topline"><span className="live-dot" /> اللعبة اللي ما بتعرف شو رح تعمل فيك</div>
        <div className="hero-copy"><p className="hero-overline">مش اختبار. مش أسئلة محفوظة. مش لعب ممل.</p><h1>اقلب<br/><span>التوقعات.</span></h1><p className="subtitle">كل جولة بتقلب شكلها. ارسم، خبّص، ركّز، اكذب، خمن، ونافس. ما في طريقة واحدة تفوز فيها.</p></div>
        <div className="play-panel"><div className="panel-heading"><span>01 / جهّز حالك</span><b>دخول سريع</b></div>
          <label htmlFor="nickname">اسمك في ساحة اللعب</label><input id="nickname" value={nickname} onChange={(event) => setNickname(event.target.value)} placeholder="شو بنناديك؟" maxLength={18} />
          <label className="match-length-label">قديش بدك تتحمّل؟</label><div className="match-lengths" role="group" aria-label="طول المباراة">
            <button type="button" className={matchLength === 5 ? "active" : ""} onClick={() => setMatchLength(5)}><strong>جرعة</strong><small>5 قلبات</small></button>
            <button type="button" className={matchLength === 10 ? "active" : ""} onClick={() => setMatchLength(10)}><strong>جلسة</strong><small>10 قلبات</small></button>
            <button type="button" className={matchLength === 15 ? "active" : ""} onClick={() => setMatchLength(15)}><strong>ماراثون</strong><small>15 قلبة</small></button></div>
          <button className="home-main-cta" onClick={() => startGame()}>فجّر أول جولة <span>↗</span></button><div className="panel-foot">ما في تدريب طويل. ادخل والعب وتعلّم بالطريقة الصعبة.</div>
          {highScore > 0 && <p className="best-score">رقمك القياسي <strong>{highScore}</strong> نقطة. لسه قابل للكسر.</p>}</div>
        <div className="home-side-quests">
          <button className="home-campaign-button" onClick={() => setScreen("campaign")}><span>02</span><strong>المهمات</strong><small>افتح مراحل وواجهات أصعب</small><b>↗</b></button>
          <button className="home-room-button" onClick={() => { setRoomPlayers([]); setScreen("rooms"); }}><span>03</span><strong>مع الشلّة</strong><small>غرف خاصة وفوضى جماعية</small><b>↗</b></button>
          <button className="home-studio-button" onClick={() => setScreen("studio")}><span>04</span><strong>اخترع مصيبة</strong><small>اصنع تحديك بنفسك</small><b>↗</b></button>
          <button className="home-map-button" onClick={startMapGame}><span>05 / WORLD HUNT</span><strong>صيّاد المواقع</strong><small>خمس خرائط · كل كيلومتر بيفرق</small><b>◎</b></button></div>
        <div className="challenge-types"><span>🎨 ارسم</span><span>🧠 تذكّر</span><span>⚡ تفاعل</span><span>🫨 ارتجل</span><span>🔀 رتّب</span><span>🎯 خمّن</span><span>👆 اكبس</span><span>🧩 فكّر</span></div>
        <div className="how-to-play"><b>قانون TWIST الوحيد</b><p>إذا حسّيت إنك فهمت اللعبة… غالباً التحدي الجاي رح يثبت العكس.</p></div>
      </section>}
      {screen === "campaign" && <section className="campaign-screen">
        <div className="campaign-hero">
          <span className="campaign-kicker">TWIST ORIGINAL CAMPAIGN</span>
          <h2>رحلة <span>TWIST</span></h2>
          <p>خمس مناطق. مهارات مختلفة. وكل فوز بيفتحلك باب جديد.</p>
          <div className="campaign-progress"><span>تقدمك</span><strong>{campaignProgress.completedChapters.length} / 5</strong><div><i style={{ width: `${(campaignProgress.completedChapters.length / 5) * 100}%` }} /></div></div>
        </div>
        <div className="campaign-chapters">
          {campaignChapters.map((chapter, index) => {
            const unlocked = index <= campaignProgress.unlockedChapter;
            const completed = campaignProgress.completedChapters.includes(index);
            return <article className={`campaign-chapter ${unlocked ? "unlocked" : "locked"} ${completed ? "completed" : ""}`} key={chapter.title}>
              <div className="chapter-number">{completed ? "✓" : unlocked ? String(index + 1).padStart(2, "0") : "🔒"}</div>
              <div className="chapter-copy"><strong>{chapter.title}</strong><span>{chapter.subtitle}</span><small>{chapter.detail}</small></div>
              <button disabled={!unlocked} onClick={() => startCampaign(index)}>{completed ? "العب مجدداً" : unlocked ? "ابدأ" : "مقفلة"}</button>
            </article>;
          })}
        </div>
        <button className="campaign-back" onClick={() => setScreen("home")}>العودة للرئيسية</button>
      </section>}

      {screen === "studio" && <ChallengeStudio onClose={() => setScreen("home")} />}

      {screen === "game" && <section className="game-wrap arena-screen">
        <div className="arena-topbar">
          <div className="arena-player"><span className="arena-avatar">{(nickname.trim() || "T").slice(0,1).toUpperCase()}</span><div><small>ساحة TWIST</small><strong>{nickname.trim() || "اللاعب الغامض"}</strong></div></div>
          <div className="arena-round"><small>الجولة</small><strong>{String(round + 1).padStart(2, "0")} <i>/ {String(roundChallenges.length).padStart(2, "0")}</i></strong></div>
        </div>
        <div className="arena-progress"><i style={{ width: `${((round + 1) / roundChallenges.length) * 100}%` }} /></div>
        <div className="arena-status-row">
          <span className="arena-status-chip"><i /> {campaignMode ? campaignChapters[campaignChapter]?.title : "تحدي مباشر"}</span>
          <span className={`arena-timer ${remaining <= 5 && !isUntimed ? "timer-warning" : ""}`}>{isUntimed ? "∞" : `00:${String(remaining).padStart(2, "0")}`}</span>
          <span className="arena-score-chip">⭐ <b>{total}</b> نقطة</span>
        </div>
        <article className={`challenge-card arena-card ${isMap ? "arena-map-card" : ""} ${answered ? "arena-answered" : ""}`}>
          <div className="arena-card-heading">
            <div className="arena-category-mark"><span>{isMap ? "🌍" : isDrawing ? "🎨" : isMemory ? "🧠" : isReaction ? "⚡" : isSorting ? "🔀" : isEstimation ? "🎯" : isTapCount ? "👆" : isTyping ? "⌨️" : "✦"}</span><div><small>التحدي الحالي</small><strong>{current.title}</strong></div></div>
            <span className="arena-category">{current.category}</span>
          </div>
          {isTwistChallenge && twistRule && <div className="twist-announcement arena-twist"><span>⚡ قلبة TWIST</span><strong>{twistRule.title}</strong><small>{twistRule.description}</small></div>}
          <div className="arena-prompt"><span>مهمتك</span><h2>{current.prompt}</h2><small>{isMap ? "المس الخريطة لتضع الدبوس. المسافة الحقيقية هي التي تحدد نقاطك." : "لا تفكر كثير… العبها بطريقتك."}</small></div>
          <div className="arena-interaction">
          {isMap ? <div className="map-challenge-area">
            <WorldMapChallenge
              guess={mapGuess}
              onGuess={setMapGuess}
              target={{ lat: current.targetLat ?? 0, lng: current.targetLng ?? 0 }}
              targetName={current.targetName ?? "الموقع الصحيح"}
              reveal={answered}
              disabled={answered || remaining === 0}
            />
            <div className="map-action-row"><span>{mapGuess ? `اختيارك: ${mapGuess.lat.toFixed(1)}° ، ${mapGuess.lng.toFixed(1)}°` : "ما حددت موقعك لسه"}</span><button onClick={submitMapGuess} disabled={answered || remaining === 0 || !mapGuess}>ثبّت الدبوس ←</button></div>
          </div> : isTapCount ? <div className="tap-count-area">
            <p>عندك عشر ثواني. خلّي إصبعك أسرع من مخك!</p>
            <button className="tap-count-button" onClick={tapCountButton} disabled={answered || remaining <= 0}>اضغطني! 👆</button>
            <strong>{tapCount} ضغطة</strong>
          </div> : isTyping ? <div className="typing-area">
            <input value={typedAnswer} onChange={(event) => setTypedAnswer(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") submitTypedAnswer(); }} placeholder="اكتب إجابتك هون" disabled={answered} />
            <button onClick={submitTypedAnswer} disabled={answered || !typedAnswer.trim()}>اعتمد الإجابة ↗</button>
          </div> : isSorting ? <div className="sorting-area">
            <p>ابنِ الترتيب الصح بالضغط على العناصر:</p>
            <div className="memory-picked">{memoryOrder.length ? memoryOrder.map((item, index) => <span className="sort-chip" key={`${item}-${index}`}>{index + 1}. {item}</span>) : <small>اختياراتك رح تظهر هون</small>}</div>
            <div className="sorting-options">{current.options.map((item) => <button key={item} onClick={() => chooseSortItem(item)} disabled={answered || memoryOrder.includes(item)}>{item}</button>)}</div>
            <div className="memory-actions"><button onClick={() => setMemoryOrder([])} disabled={answered || memoryOrder.length === 0}>إعادة</button><button onClick={submitSorting} disabled={answered || memoryOrder.length !== (current.memorySequence?.length ?? 4)}>اعتماد الترتيب</button></div>
          </div> : isEstimation ? <div className="estimation-area">
            <strong>{estimateValue}</strong>
            <input type="range" min={current.minValue ?? 0} max={current.maxValue ?? 100} value={estimateValue} onChange={(event) => setEstimateValue(Number(event.target.value))} disabled={answered} />
            <div><span>{current.minValue ?? 0}</span><span>{current.maxValue ?? 100}</span></div>
            <button onClick={submitEstimation} disabled={answered}>اعتمد تقديرك ↗</button>
          </div> : isDrawing ? <div className="drawing-area">
            <p className="drawing-word">🎨 ارسم: <strong>{current.drawPrompt ?? "شيء من خيالك"}</strong></p>
            <p className="drawing-hint">ارسم بإصبعك داخل المساحة. ممنوع كتابة الكلمة!</p>
            <canvas ref={drawingCanvasRef} className="drawing-canvas" width={720} height={320} onPointerDown={startDrawing} onPointerMove={continueDrawing} onPointerUp={stopDrawing} onPointerCancel={stopDrawing} />
            <div className="drawing-actions"><button onClick={clearDrawing} disabled={answered || drawingStrokes === 0}>مسح وإعادة</button><button onClick={submitDrawing} disabled={answered || drawingStrokes === 0}>أنهي الرسم ✓</button></div>
            <small className="drawing-count">{drawingStrokes === 0 ? "ارسم أي شيء حتى تقدر تسلّم" : `${drawingStrokes} حركة رسم`}</small>
          </div> : isMemory ? <div className="memory-area">
            {memoryVisible ? <>
              <p className="memory-instruction">احفظ التسلسل قبل ما يختفي!</p>
              <div className="memory-sequence">{(current.memorySequence ?? []).map((symbol, index) => <span key={`${symbol}-${index}`}>{symbol}</span>)}</div>
              <p className="reaction-hint">جاهز؟ الرموز رح تختفي بعد لحظات.</p>
            </> : <>
              <p className="memory-instruction">هسا دورك! أعد الرموز بنفس الترتيب.</p>
              <div className="memory-picked">{memoryOrder.length ? memoryOrder.map((symbol, index) => <span key={`${symbol}-${index}`}>{symbol}</span>) : <small>ابدأ اختيارك</small>}</div>
              <div className="memory-options">{current.options.map((symbol) => <button key={symbol} onClick={() => chooseMemorySymbol(symbol)} disabled={answered || memoryOrder.includes(symbol)}>{symbol}</button>)}</div>
              <div className="memory-actions"><button onClick={() => setMemoryOrder([])} disabled={answered || memoryOrder.length === 0}>إعادة</button><button onClick={submitMemory} disabled={answered || memoryOrder.length !== (current.memorySequence?.length ?? 4)}>اختبر ذاكرتك</button></div>
            </>}
          </div> : isReaction ? <div className="reaction-area">
            <button className={`reaction-target ${reactionPhase === "ready" ? "reaction-ready" : ""}`} onClick={tapReaction} disabled={answered}>
              {answered ? (selected === -1 ? "فاتتك الإشارة!" : "ضربة موفقة!") : reactionPhase === "ready" ? "اضغط الآن!" : "استنى… لا تتحرك"}
            </button>
            <p className="reaction-hint">{answered ? (results[results.length - 1]?.detail ?? "") : reactionPhase === "ready" ? "هساااا!" : "الإشارة رح تظهر فجأة. لا تنغش."}</p>
          </div> : <div className="options-grid arena-options">
            {current.options.map((option, index) => {
              let state = "";
              if (answered && index === current.answer) state = " correct";
              else if (answered && index === selected) state = " wrong";
              return <button key={`${index}-${option}`} className={`option-button arena-option${state}${firstOptionLocked && index === 0 ? " option-locked" : ""}`} onClick={() => chooseOption(index)} disabled={answered || (firstOptionLocked && index === 0)}><span className="option-index">{String.fromCharCode(65 + index)}</span><b>{option}</b><i>{firstOptionLocked && index === 0 ? "ممنوع" : "↗"}</i></button>;
            })}
          </div>}
          </div>
          {answered && <div className={`feedback arena-feedback ${results[results.length - 1]?.correct || results[results.length - 1]?.points > 0 ? "good" : ""}`}>
            <strong>{isMap ? `حصلت على ${results[results.length - 1]?.points ?? 0} نقطة` : isMemory || isSorting || isEstimation || isTapCount ? `نتيجتك ${results[results.length - 1]?.points ?? 0} نقطة` : isReaction ? (selected === -1 ? "استعجلت! ❌" : `زمنك ممتاز! +${results[results.length - 1]?.points ?? 0} نقطة`) : isTyping ? (results[results.length - 1]?.correct ? `إجابة صحيحة! +${results[results.length - 1]?.points ?? 0} نقطة` : "الإجابة مش صحيحة") : isDrawing ? `أكملت المهمة! +${results[results.length - 1]?.points ?? 0} نقطة` : selected === current.answer ? "إجابة صحيحة! +" + (results[results.length - 1]?.points ?? 0) + " نقطة" : selected === -1 ? "خلص الوقت!" : "مش هالمرة!"}</strong>
            <span>{results[results.length - 1]?.detail ?? current.note}</span>
          </div>}
          <div className="arena-card-footer"><span>{answered ? "النتيجة تسجلت — التحدي التالي قريب" : "العب بذكاء، العب بسرعة، ولا تخاف تخبّص"}</span><b>{answered ? "✓" : "● LIVE"}</b></div>
        </article>
        <div className="arena-bottom-score"><div><small>رصيدك في الجولة</small><strong>{total}</strong></div><span>كل نقطة بتقرّبك من الصدارة</span></div>
      </section>}

      {screen === "results" && <section className="results-wrap">
        <div className="eyebrow"><span className="pulse" /> خلصت الجولة!</div>
        <h1 className="result-title">{campaignMode ? <>اجتزت<br /><span>المرحلة!</span></> : <>أحسنت<br /><span>{nickname.trim() || "يا بطل"}!</span></>}</h1>
        <div className="score-card"><span>رصيدك من المهارة</span><strong>{total}</strong><small>من {maxPossible} نقطة</small></div>
        <div className="result-stats"><div><strong>{results.filter((item) => item.correct).length}</strong><span>إجابات صحيحة</span></div><div><strong>{results.filter((item) => !item.correct).length}</strong><span>أخطاء / وقت</span></div><div><strong>{Math.max(highScore, total)}</strong><span>أفضل نتيجة</span></div></div>
        {campaignMode && <div className={`campaign-win-note ${total >= 500 ? "passed" : "retry"}`}><strong>{total >= 500 ? `🏅 ${campaignChapters[campaignChapter]?.title} اكتملت!` : "لسه ما اجتزت المرحلة"}</strong><span>{total >= 500 ? (campaignChapter < 4 ? `فتحت المرحلة التالية: ${campaignChapters[campaignChapter + 1].title}` : "أنهيت الرحلة كاملة. صرت من أساطير TWIST!") : "اجمع 500 نقطة على الأقل حتى تفتح المنطقة التالية. جرّب مرة ثانية!"}</span><small>{total >= 1200 ? "⭐⭐⭐ أداء أسطوري" : total >= 900 ? "⭐⭐ أداء ممتاز" : total >= 500 ? "⭐ اجتزت المرحلة" : "الهدف: 500 نقطة"}</small></div>}
        {roomPlayers.length > 1 && <div className="room-results"><h3>🏆 ترتيب الغرفة</h3>{[...roomPlayers].sort((x, y) => (y.score ?? -1) - (x.score ?? -1)).map((player, index) => <div className="room-result-row" key={player.id}><strong>{index + 1}. {player.name}</strong><span>{player.finished ? `${player.score ?? 0} نقطة` : "لم ينهِ الجولة بعد"}</span></div>)}</div>}
        <div className="review-list"><h3>مراجعة الجولة</h3>{results.map((item, index) => <div className="review-row" key={index}><span className={item.correct ? "review-mark good-mark" : "review-mark"}>{item.correct ? "✓" : "×"}</span><div><strong>{index + 1}. {item.challenge.title}</strong><small>{item.challenge.kind && item.challenge.kind !== undefined ? (item.detail ?? item.challenge.note) : `${item.challenge.prompt} · الصحيح: ${item.challenge.options[item.challenge.answer]}`}</small></div><b>{item.points}</b></div>)}</div>
        <div className="result-actions">{roomPlayers.length > 1 ? <button onClick={() => setScreen("rooms")}>العودة للغرفة 👥</button> : campaignMode ? <button onClick={() => startCampaign(total >= 500 ? Math.min(4, campaignChapter + 1) : campaignChapter)}>{total >= 500 && campaignChapter < 4 ? "المرحلة التالية ←" : "أعد المرحلة ↻"}</button> : <button onClick={() => startGame()}>جولة جديدة ↻</button>}<button className="secondary-button" onClick={backHome}>الرئيسية</button></div>
      </section>}

      <RoomLobby open={screen === "rooms"} active={screen === "rooms" || roomMode} nickname={nickname} onClose={() => setScreen("home")} makeRound={makeRoomRound} onStart={(payload) => startGame(payload)} gameResult={roomResult} onLeaderboard={setRoomPlayers} />
      <footer>TWIST © {new Date().getFullYear()} <span>كل ثانية بتفرق.</span></footer>
    </main>
  );
}
