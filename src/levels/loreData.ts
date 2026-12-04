export interface LoreFragment {
  id: string;
  worldId: number;
  stageLabelAr: string;
  titleAr: string;
  textAr: string;
}

export const LORE_FRAGMENTS: Record<string, LoreFragment> = {
  // World 1 — Emerald Valley
  w1_l1: {
    id: 'w1_l1',
    worldId: 1,
    stageLabelAr: '1-1',
    titleAr: 'نبض البارتكل الأول',
    textAr: 'قبل أن يسقط الظلام، كان البارتكل الأرجواني ينبض كقلبٍ واحدٍ يغذي العوالم الأربعة بالألوان.',
  },
  w1_l2: {
    id: 'w1_l2',
    worldId: 1,
    stageLabelAr: '1-3',
    titleAr: 'صدى مِيف في الجذور',
    textAr: '«لو كان الغصن منقسماً بين النور والظل، فإن الورقة الحية لا تنسى لونها الأخضر أبداً.»',
  },
  w1_l3: {
    id: 'w1_l3',
    worldId: 1,
    stageLabelAr: '1-5',
    titleAr: 'بصمة الصمت',
    textAr: 'تسلّل الملك نيل من شقٍّ يُدعى 404؛ سرق اللون وترك الصدى الرمادي يتردّد في الحجارة.',
  },
  w1_l4: {
    id: 'w1_l4',
    worldId: 1,
    stageLabelAr: '1-7',
    titleAr: 'بذرة الصفحة النقية',
    textAr: 'حيثما وطئت قدماك أيها المسافر الأبيض، تستيقظ البذور الخفية من سبات العدم.',
  },

  // World 2 — Crimson Castle
  w2_l1: {
    id: 'w2_l1',
    worldId: 2,
    stageLabelAr: '2-1',
    titleAr: 'سجلات القلعة القرمزية',
    textAr: 'كانت هذه المخطوطات تحفظ ذاكرة الرياح، قبل أن تُختم بالأشعة القرمزية وتُطوى بالخوف.',
  },
  w2_l2: {
    id: 'w2_l2',
    worldId: 2,
    stageLabelAr: '2-3',
    titleAr: 'ريشة رَفيف المنسية',
    textAr: '«طويتُ جناحيّ من ورقةٍ بيضاء وقطرة حبر قرمزي... انتظرني عند أعلى شرفة!»',
  },
  w2_l3: {
    id: 'w2_l3',
    worldId: 2,
    stageLabelAr: '2-5',
    titleAr: 'مرسوم الرقابة',
    textAr: 'أمر الملك نيل بمصادرة كل جملةٍ تُشير إلى الحرية، فأقام مقصّ الرقابة حارساً على الجسور.',
  },
  w2_l4: {
    id: 'w2_l4',
    worldId: 2,
    stageLabelAr: '2-7',
    titleAr: 'حبر الذهب المتبقي',
    textAr: 'تحت طبقات الرماد، لا تزال خيوط الحرير القرمزي تلمع كلما لامسها روحٌ لا تخشى السقوط.',
  },

  // World 3 — Electric Ink Sea
  w3_l1: {
    id: 'w3_l1',
    worldId: 3,
    stageLabelAr: '3-1',
    titleAr: 'مدّ البحر الأزرق',
    textAr: 'هنا كانت الأمواج تكتب قصائدها على الشواطئ، إلى أن تجمدت القطرات في سماءٍ كهربائية.',
  },
  w3_l2: {
    id: 'w3_l2',
    worldId: 3,
    stageLabelAr: '3-3',
    titleAr: 'صوت مِيرو الهادر',
    textAr: '«إذا أغلقوا الأبواب بالحجر، فاضرب الأرض بقفزةٍ تهزّ الأعماق حتى تنكسر!»',
  },
  w3_l3: {
    id: 'w3_l3',
    worldId: 3,
    stageLabelAr: '3-5',
    titleAr: 'سرّ السلاح الدامي',
    textAr: 'سجن الملك نيل البارتكل الأرجواني داخل مكعب الدماء ليصنع درعاً لا يخترقه السيف.',
  },
  w3_l4: {
    id: 'w3_l4',
    worldId: 3,
    stageLabelAr: '3-7',
    titleAr: 'فانوس الغواص القديم',
    textAr: 'كل خطٍّ عربيٍّ منقوش على هذه الجزر يحرس طريق النجاة لمن يملك قلب مستكشف.',
  },

  // World 4 — Solar Spire & Void
  w4_l1: {
    id: 'w4_l1',
    worldId: 4,
    stageLabelAr: '4-1',
    titleAr: 'ساعات الشمس المكسورة',
    textAr: 'توقفت تروس البرج الذهبي لحظة انكسار النواة، وبقيت العقارب تنتظر من يديرها بالضوء.',
  },
  w4_l2: {
    id: 'w4_l2',
    worldId: 4,
    stageLabelAr: '4-3',
    titleAr: 'أصل الملك نيل',
    textAr: 'كان نيل يوماً حارس الأرقام الضائعة... حتى ابتلعه رعب الخطأ 404 فظنّ أن الفراغ هو الكمال.',
  },
  w4_l3: {
    id: 'w4_l3',
    worldId: 4,
    stageLabelAr: '4-5',
    titleAr: 'عهد الأرواح الثلاث',
    textAr: 'درع مِيف، وجناح رَفيف، وصدمة مِيرو... خيوطٌ ثلاث تنسج طريق الصفحة النقية.',
  },
  w4_l4: {
    id: 'w4_l4',
    worldId: 4,
    stageLabelAr: '4-7',
    titleAr: 'نبوءة تطهير البارتكل',
    textAr: '«لن يُهزم الظلام بسلاح مثله؛ وحده النقاء قادرٌ على إعادة كتابة العدم إلى نور.»',
  },
};
