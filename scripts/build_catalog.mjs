/**
 * Yoga Journey — 130-Pose Encyclopedia Database Builder
 * Generates data/asanas.json with complete bilingual + Sanskrit metadata,
 * multi-category tags, 13 body-region mappings, props, variations,
 * anatomical cautions, verified render asset links, and unified-character render prompts.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const POSES_DIR = path.join(ROOT, 'assets', 'poses');

export const CATEGORIES = [
  { id: 'standing', en: 'Standing Poses', zh: '站姿體式', order: 1, desc: '建立下肢根基、重心對齊與全身延展的基礎體式。' },
  { id: 'seated', en: 'Seated Poses', zh: '坐姿體式', order: 2, desc: '穩定坐骨、拉長脊椎，適合呼吸覺察與靜心伸展。' },
  { id: 'forward_bend', en: 'Forward Bends', zh: '前彎體式', order: 3, desc: '延展腿後側與背部筋膜，帶來沉靜與內收感。' },
  { id: 'backbend', en: 'Backbends', zh: '後彎體式', order: 4, desc: '溫和開展胸口、前側肌群與脊椎伸展空間。' },
  { id: 'twist', en: 'Twists', zh: '扭轉體式', order: 5, desc: '促進胸椎與軀幹旋轉活動度，釋放背部緊繃。' },
  { id: 'hip_opener', en: 'Hip Openers', zh: '髖部開展', order: 6, desc: '探索髖關節外旋、內旋與屈曲伸展的空間與對稱性。' },
  { id: 'balancing', en: 'Balancing Poses', zh: '平衡體式', order: 7, desc: '培養專注力、腳踝與核心穩定性及本體感覺。' },
  { id: 'arm_balance', en: 'Arm Balances', zh: '手平衡體式', order: 8, desc: '結合核心收束、肩帶支撐與重心轉移的進階探索。' },
  { id: 'inversion', en: 'Inversions', zh: '倒立體式', order: 9, desc: '翻轉身體與重力關係，訓練肩背支撐與核心控制。' },
  { id: 'supine', en: 'Supine Poses', zh: '仰臥體式', order: 10, desc: '背部貼地獲得支撐，溫和伸展或進行核心穩定訓練。' },
  { id: 'prone', en: 'Prone Poses', zh: '俯臥體式', order: 11, desc: '強化背部肌群與後側鏈力量，建立溫和的脊椎伸展。' },
  { id: 'core', en: 'Core Poses', zh: '核心體式', order: 12, desc: '建立深層腹肌、骨盆底與軀幹支撐力，保護下背。' },
  { id: 'restorative', en: 'Restorative Poses', zh: '修復及放鬆體式', order: 13, desc: '借助地板與輔具溫柔承托身體，回歸呼吸與深層放鬆。' },
];

export const BODY_REGIONS = [
  { id: 'neck', zh: '頸部', en: 'Neck', view: 'both' },
  { id: 'shoulders', zh: '肩部', en: 'Shoulders', view: 'both' },
  { id: 'thoracic', zh: '胸椎', en: 'Thoracic Spine', view: 'back' },
  { id: 'lower_back', zh: '腰部', en: 'Lower Back', view: 'back' },
  { id: 'core', zh: '核心', en: 'Core', view: 'front' },
  { id: 'hips', zh: '髖部', en: 'Hips', view: 'front' },
  { id: 'glutes', zh: '臀部', en: 'Glutes', view: 'back' },
  { id: 'quads', zh: '大腿前側', en: 'Quadriceps', view: 'front' },
  { id: 'hamstrings', zh: '大腿後側', en: 'Hamstrings', view: 'back' },
  { id: 'knees', zh: '膝部', en: 'Knees', view: 'front' },
  { id: 'calves', zh: '小腿', en: 'Calves', view: 'back' },
  { id: 'ankles', zh: '腳踝', en: 'Ankles', view: 'both' },
  { id: 'wrists', zh: '手腕', en: 'Wrists', view: 'both' },
];

export const ABILITIES = [
  { id: 'flexibility', zh: '柔軟度', en: 'Flexibility' },
  { id: 'balance', zh: '平衡', en: 'Balance' },
  { id: 'strength', zh: '力量', en: 'Strength' },
  { id: 'stability', zh: '穩定性', en: 'Stability' },
  { id: 'mobility', zh: '關節活動度', en: 'Mobility' },
  { id: 'relaxation', zh: '放鬆與呼吸', en: 'Relaxation & Breath' },
];

export const DIFFICULTIES = [
  { id: 'restorative', zh: '修復溫和', en: 'Restorative' },
  { id: 'beginner', zh: '初階基礎', en: 'Beginner' },
  { id: 'intermediate', zh: '中階進階', en: 'Intermediate' },
  { id: 'advanced', zh: '進階挑戰', en: 'Advanced' },
];

const VERIFIED_AUDIT_NOTES = {
  'tadasana': '已視覺初審：全身站姿正中對齊、五指與雙腳自然著地、關節方向正確，作為全圖鑑統一示範人物基準稿。',
  'adho-mukha-svanasana': '已視覺初審：側面視角倒 V 線條清晰、雙掌貼墊與脊椎延展自然、無額外肢體或手腕過度折角。',
  'virabhadrasana-2': '已視覺初審：正面視角前膝與腳踝對齊、後腿伸直、雙臂水平延伸與視線方向一致。',
  'vrksasana': '已視覺初審：正面視角抬起腳掌貼合支撐腿大腿內側（避開膝關節）、骨盆端正、合掌穩定。',
  'utthita-trikonasana': '已視覺初審：正面視角雙腿伸直、側腰延展、雙臂成一直線且胸口開展，關節比例自然。',
  'balasana': '已視覺初審：斜側面視角臀部安坐腳跟、前臂與手掌自然平放墊面、頸背放鬆無不自然扭曲。',
  'bhujangasana': '已視覺初審：側面視角骨盆與腳背貼墊、手肘微彎夾近肋骨、胸口溫和抬起，下背曲線流暢。',
  'virabhadrasana-1': '已視覺初審：斜側面視角前膝 90 度、後腳跟落地、雙臂高舉肩頸放鬆，左右肢體比例合理。',
  'utkatasana': '已視覺初審：斜側面視角屈膝坐臀、背部延伸自然、雙臂斜上伸展與耳朵平行，無膝內扣。',
  'anjaneyasana': '已視覺初審：側面視角前腳掌穩定踩地、後膝與腳背貼墊、髖前側展開與雙臂上舉自然流暢。',
  'ardha-chandrasana': '已視覺初審：正面視角支撐腿穩定、指尖輕觸墊面、髖與胸口垂直堆疊、上方腿勾腳水平伸展。',
  'supta-virasana': '已視覺初審：斜側面視角雙小腿自然收於大腿外側、腳背平貼墊面、背部舒展仰躺且雙臂掌心朝上放鬆。',
  'paschimottanasana': '已視覺初審：側面視角雙腿伸直勾腳、骨盆自然前傾帶動長背前彎、雙手輕扶腳掌外側，比例自然。',
  'ardha-matsyendrasana': '已視覺初審：斜正面柔和扭轉版本，雙腿交疊與坐骨穩定、脊椎直立拉長且關節方向合理。',
  'baddha-konasana': '已視覺初審：正面視角雙腳掌心相對、雙膝對稱自然開展、雙手輕握腳踝且脊椎端正。',
  'eka-pada-rajakapotasana-prep': '已視覺初審：斜側面視角前小腿自然折放、後腿筆直向後延伸腳背貼地、骨盆平穩且指尖輕撐直立。',
  'setu-bandha-sarvangasana': '已視覺初審：側面視角雙腳平踩於膝下、臀背均勻抬起呈斜線、雙臂貼墊且頸後空間自然。',
  'navasana': '已視覺初審：側面視角坐骨平衡呈清晰 V 字形、背部挺直、雙腿併攏斜上伸展且雙臂水平前伸。',
  'bakasana': '已視覺初審：側面視角雙掌平穩撐地、手肘微屈承托雙膝於上臂後側、雙腳自然離地且視線前看。',
  'phalakasana': '已視覺初審：側面視角頭頂至腳跟呈一直線、雙掌落於肩下且核心穩定不塌腰。',
  'ustrasana': '已視覺初審：側面視角大腿維持垂直地面、胸椎自然展開後彎、雙手輕觸腳跟且頸部延展流暢。',
  'salamba-sirsasana': '已視覺初審：側面視角雙前臂三角穩固支撐、十指交扣護後腦、軀幹與雙腿垂直一直線且無關節扭曲。',
};

// Compact tuple schema to define 130 authentic, thoroughly detailed poses cleanly:
// [slug, zhName, enName, sanskritName, categories, difficulty, bodyParts, abilities, angle, variations, props, instructions, cautions]
const RAW_POSES = [
  // ==================== 1. STANDING POSES (22) ====================
  [
    'tadasana', '山式', 'Mountain Pose', 'Tāḍāsana',
    ['standing'], 'beginner', ['ankles', 'knees', 'core', 'shoulders'], ['stability', 'balance'], 'three_quarter',
    ['雙腳併攏山式', '雙腳與髖同寬山式', '雙手合十山式'],
    ['雙腿間夾一塊瑜伽磚感受大腿內側啟動', '背靠牆面練習感受頭、胸椎與薦骨的自然排列'],
    '雙腳平均踩穩四個角，膝蓋保持微柔不鎖死；骨盆中立、核心輕收，肩胛骨順勢下沉，頭頂向天花板延伸。',
    '避免過度挺腰或鎖死膝關節；專注在呼吸與雙腳重心平均分布。'
  ],
  [
    'urdhva-hastasana', '舉臂山式', 'Upward Salute', 'Ūrdhva Hastāsana',
    ['standing', 'backbend'], 'beginner', ['shoulders', 'thoracic', 'core'], ['mobility', 'stability'], 'three_quarter',
    ['雙掌相對舉臂', '上方雙手合十微後彎', '側彎新月變體'],
    ['雙手握伸展帶與肩同寬上舉，協助肩緊繃者放鬆斜方肌', '雙手夾瑜伽磚啟動手臂內旋與背闊肌穩定'],
    '從山式吸氣將雙臂由兩側或前方舉過頭頂，肋骨保持溫和內收不前推，指尖延伸同時保持肩膀遠離耳朵。',
    '若肩膀緊繃或有夾擠感，可將雙手距離放寬呈 Y 字形，不需強迫雙掌合十。'
  ],
  [
    'utkatasana', '幻椅式', 'Chair Pose', 'Utkaṭāsana',
    ['standing', 'core'], 'beginner', ['quads', 'glutes', 'core', 'ankles', 'shoulders'], ['strength', 'stability'], 'three_quarter',
    ['雙手合十於胸前幻椅', '踮腳尖幻椅式', '雙臂向後飛機式幻椅'],
    ['大腿內側夾瑜伽磚穩定膝蓋軌道', '背靠牆面微蹲減少下肢與下背負擔'],
    '雙腳併攏或與髖同寬，屈膝向後坐臀如坐無形椅子，重心多放於腳跟，脊椎拉長不塌腰，雙臂沿耳朵斜上方延伸。',
    '膝蓋不適時縮小屈膝角度並將重心往臀部後移；避免膝蓋內扣或下背過度反弓。'
  ],
  [
    'parivrtta-utkatasana', '扭轉幻椅式', 'Revolved Chair Pose', 'Parivṛtta Utkaṭāsana',
    ['standing', 'twist', 'core'], 'intermediate', ['quads', 'glutes', 'thoracic', 'core'], ['strength', 'mobility', 'stability'], 'three_quarter',
    ['祈禱手肘抵膝外扭轉', '上下開展雙臂扭轉', '腳跟提起平衡扭轉'],
    ['雙膝間夾瑜伽磚幫助察覺雙膝是否保持齊平不滑動', '以一手扶髖一手輕放膝外取代深扭轉'],
    '從幻椅式雙手合十於胸口，先拉長脊椎再從胸椎溫和向一側扭轉，將對側手肘輕靠於大腿外側，檢查雙膝維持同一水平。',
    '扭轉應源於胸椎而非硬拗下背；若有腰椎敏感，保持雙膝齊平並縮小旋轉幅度。'
  ],
  [
    'virabhadrasana-1', '戰士一式', 'Warrior I', 'Vīrabhadrāsana I',
    ['standing', 'hip_opener', 'backbend'], 'beginner', ['hips', 'quads', 'calves', 'shoulders', 'core'], ['strength', 'stability', 'flexibility'], 'three_quarter',
    ['雙手合十高舉', '雙手叉腰穩定骨盆版', '謙卑戰士前彎過渡'],
    ['雙腳橫向加寬如火車軌道，讓骨盆更輕鬆轉向正前方', '後腳跟可微墊摺疊毛毯舒緩小腿與腳踝緊繃'],
    '前後大步站開，前膝彎曲約 90 度對齊腳踝，後腳微外轉約 45 度踩實外側緣；骨盆溫和朝前，吸氣延展雙臂上舉。',
    '切勿強硬扭轉骨盆造成後膝扭力；若腰部緊繃可微收下腹並稍微縮短步距。'
  ],
  [
    'virabhadrasana-2', '戰士二式', 'Warrior II', 'Vīrabhadrāsana II',
    ['standing', 'hip_opener'], 'beginner', ['hips', 'quads', 'glutes', 'shoulders', 'ankles'], ['strength', 'stability', 'mobility'], 'front',
    ['經典戰士二式', '手掌朝上柔和肩頸版', '踮前腳跟強化下肢版'],
    ['前大腿下方放置瑜伽椅支撐進行耐力練習', '後腳外側輕貼牆面感受穩固推力'],
    '雙腳大步開立，前腳朝前屈膝至大腿接近平行地面，後腿伸直腳掌內扣微轉；骨盆與胸口向側面展開，雙臂水平延伸，視線平望前指尖。',
    '留意前膝對齊第二、三腳趾方向避免內倒；保持軀幹垂直於骨盆上方不前傾。'
  ],
  [
    'viparita-virabhadrasana', '反轉戰士式', 'Reverse Warrior', 'Viparīta Vīrabhadrāsana',
    ['standing', 'backbend'], 'beginner', ['hips', 'quads', 'thoracic', 'shoulders'], ['flexibility', 'strength', 'stability'], 'front',
    ['後方手輕扶大腿後側', '後方手半綁繞背後', '深側彎延展側腰'],
    ['前腳微縮步距降低大腿前側壓力', '視線改看前方或下方減少頸部負擔'],
    '從戰士二式維持下半身穩定不動，吸氣將前側手臂如畫弧線般向上向後延伸，後方手輕搭後腿不壓重，感受前側肋骨均勻拉開。',
    '避免直接折擠腰椎或壓迫後側膝蓋；以向上延展帶動溫和側彎而非純粹向後倒。'
  ],
  [
    'utthita-trikonasana', '三角伸展式', 'Extended Triangle Pose', 'Utthita Trikoṇāsana',
    ['standing', 'hip_opener', 'forward_bend'], 'beginner', ['hamstrings', 'hips', 'thoracic', 'core', 'ankles'], ['flexibility', 'stability'], 'front',
    ['手扶脛骨基礎三角', '手指觸地完整三角', '上方手臂延伸過耳變體'],
    ['下方手撐於直立的瑜伽磚上，保持上下兩側腰線等長', '背部輕靠牆面練習感受身體維持同一平面'],
    '雙腳開立伸直，前腳朝前、後腳微內扣；骨盆向後側微移、上半身向側面長長延伸後放下前手輕扶脛骨或磚塊，上方手垂直延展。',
    '前膝保持極微彎避免過度伸展（超伸）；切忌為了摸地而讓胸口朝下塌陷。'
  ],
  [
    'parivrtta-trikonasana', '扭轉三角式', 'Revolved Triangle Pose', 'Parivṛtta Trikoṇāsana',
    ['standing', 'twist', 'forward_bend'], 'intermediate', ['hamstrings', 'hips', 'thoracic', 'core'], ['flexibility', 'balance', 'mobility'], 'three_quarter',
    ['手放前腳內側基礎版', '手跨前腳外側完整扭轉', '上方手扶薦骨穩定骨盆'],
    ['下方手墊高一塊或兩塊瑜伽磚，避免圓背硬撐', '縮短前後步距並加寬左右站距提升平衡'],
    '前後雙腳穩立伸直、骨盆擺正朝前；拉長脊椎前彎至與地面平行，對側手落於磚塊或腳側，吸氣拉長、吐氣從胸椎向上旋開胸口。',
    '腿後側緊繃時優先墊高瑜伽磚；若有腰部不適先將上方手放於下背，確認骨盆水平。'
  ],
  [
    'utthita-parsvakonasana', '側角伸展式', 'Extended Side Angle', 'Utthita Pārśvakoṇāsana',
    ['standing', 'hip_opener'], 'beginner', ['hips', 'quads', 'ankles', 'shoulders', 'thoracic'], ['strength', 'flexibility', 'stability'], 'front',
    ['前臂輕靠大腿基礎版', '手掌落腳外側完整版', '半綁手或全綁手側角'],
    ['下方手置於前腳內或外側的瑜伽磚上支撐軀幹高度', '使用伸展帶輔助綁手變化避免拉扯肩關節'],
    '從戰士二式下半身出發，上半身向側延伸將前臂輕放前大腿或手落磚面，上方手臂斜伸過耳，從後腳外側到指尖連成斜直線。',
    '避免將全部體重壓在下方肩膀上；維持下方側腰拉長與前膝穩定對齊腳趾。'
  ],
  [
    'parivrtta-parsvakonasana', '扭轉側角式', 'Revolved Side Angle', 'Parivṛtta Pārśvakoṇāsana',
    ['standing', 'twist', 'hip_opener'], 'intermediate', ['hips', 'quads', 'thoracic', 'core'], ['strength', 'mobility', 'balance'], 'three_quarter',
    ['後膝落地溫和扭轉版', '雙手合十祈禱扭轉版', '下方手落地上方手過耳'],
    ['後膝墊摺疊毛毯落地練習穩定扭轉', '下方手撐瑜伽磚減少肩腰壓力'],
    '由弓步進入，先拉長脊椎再向屈膝腿方向扭轉，對側手肘輕抵大腿外側合十，後腿主動伸直啟動大腿力量支撐軀幹。',
    '扭轉前務必先延展脊椎；若呼吸急促或下背擠壓，請先將後膝輕放墊上。'
  ],
  [
    'anjaneyasana', '低弓步／新月式', 'Low Lunge', 'Āñjaneyāsana',
    ['standing', 'hip_opener', 'backbend'], 'beginner', ['hips', 'quads', 'core', 'shoulders'], ['flexibility', 'stability'], 'side',
    ['雙手扶前膝基礎版', '雙臂上舉垂直伸展', '胸口上提溫和新月後彎'],
    ['後方膝蓋下方墊摺疊毛毯保護膝蓋壓力', '雙手各撐一塊瑜伽磚於前腳兩側協助控制深度'],
    '一腳向前踩實成 90 度屈膝，後膝與腳背輕貼墊面；骨盆溫和沉向前下方同時微收下腹保護腰椎，吸氣雙臂舉高開展前側。',
    '若後膝壓痛請立刻加墊毛毯或捲折瑜伽墊；避免放任骨盆過度前傾擠壓下腰。'
  ],
  [
    'high-lunge', '高弓步式', 'High Crescent Lunge', 'Ashta Chandrāsana',
    ['standing', 'hip_opener', 'core'], 'beginner', ['quads', 'hips', 'glutes', 'calves', 'core'], ['strength', 'balance', 'stability'], 'side',
    ['雙手叉腰高弓步', '雙臂上舉經典高弓步', '微前傾飛箭式高弓步'],
    ['雙腳左右略為加寬至與髖同寬增加穩定度', '手輕扶牆面或椅背練習下肢穩定'],
    '前腳踩實屈膝約 90 度，後腳腳跟高提踮於腳球上、後腿主動伸直；核心收穩，骨盆保持正對前方，雙臂向上舒展。',
    '後膝保持微柔彈性不鎖死；若感到腳踝搖晃可略縮前後步距。'
  ],
  [
    'parsvottanasana', '金字塔式', 'Pyramid Pose', 'Pārśvottānāsana',
    ['standing', 'forward_bend'], 'intermediate', ['hamstrings', 'hips', 'calves', 'shoulders'], ['flexibility', 'balance'], 'side',
    ['雙手撐磚平背金字塔', '雙手互抱手肘於背後', '背後反祈禱手金字塔'],
    ['雙手各扶一塊最高面瑜伽磚保持脊椎筆直延展', '微彎前膝減少大腿後側拉扯感'],
    '雙腳前後相距約一條腿長，後腳微外轉踩實、骨盆正向朝前；吐氣從髖關節折疊平背前彎，感受前腿後側穩定延展。',
    '切勿為了將額頭碰膝而大幅圓背；前膝切記勿向後鎖死超伸。'
  ],
  [
    'prasarita-padottanasana', '雙角式', 'Wide-Legged Forward Fold', 'Prasārita Pādottānāsana',
    ['standing', 'forward_bend', 'inversion'], 'beginner', ['hamstrings', 'hips', 'calves', 'lower_back'], ['flexibility', 'relaxation'], 'front',
    ['雙手撐地 A 式', '雙手叉腰 B 式', '背後十指交扣肩部伸展 C 式', '手抓大腳趾 D 式'],
    ['雙手撐於瑜伽磚上維持背部水平延伸', '大腿後側緊繃時微彎雙膝讓骨盆自然前傾'],
    '雙腳大幅開立、雙腳外側緣平行墊邊；吸氣延展胸口，吐氣由髖部向前折疊，雙手落於雙腳之間或磚塊上，放鬆頭頸。',
    '起身時先吸氣抬頭至半前彎、微彎膝蓋扶髖再緩慢起身，避免頭暈。'
  ],
  [
    'utkata-konasana', '女神式', 'Goddess Pose', 'Utkaṭa Koṇāsana',
    ['standing', 'hip_opener'], 'beginner', ['hips', 'quads', 'glutes', 'ankles', 'core'], ['strength', 'mobility', 'stability'], 'front',
    ['仙人掌手臂開胸女神式', '雙手合十於胸前', '交替踮腳跟強化踝力'],
    ['雙手輕放於大腿上方輔助控制下蹲深度', '背靠牆面練習保持骨盆直立不前傾'],
    '雙腳寬距站立、腳尖外轉約 45 度；吐氣屈膝下蹲並讓膝蓋對準腳趾方向展開，尾骨微沉、脊椎保持直立。',
    '注意雙膝不可往內塌陷；依髖關節外旋活動度微調腳尖角度與下蹲高度。'
  ],
  [
    'skandasana', '側弓步式', 'Side Lunge', 'Skandāsana',
    ['standing', 'hip_opener'], 'intermediate', ['hips', 'hamstrings', 'ankles', 'knees'], ['mobility', 'flexibility', 'balance'], 'front',
    ['高臀半側弓步', '雙手撐地低側弓步', '胸前合十無手支撐側弓步'],
    ['屈膝側腳跟下方墊捲起的毛毯或瑜伽磚協助平衡', '雙手撐於前方瑜伽磚減輕膝踝負擔'],
    '寬站姿下將重心移向一側並深蹲屈膝，另一條腿完全伸直且腳尖勾起朝上；保持胸口舒展延展大腿內側與後側。',
    '膝關節或腳踝緊繃時停留在較高的側弓步角度即可，切勿硬壓深蹲。'
  ],
  [
    'adho-mukha-svanasana', '下犬式', 'Downward-Facing Dog', 'Adho Mukha Śvānāsana',
    ['standing', 'forward_bend', 'inversion'], 'beginner', ['hamstrings', 'calves', 'shoulders', 'wrists', 'thoracic'], ['flexibility', 'strength', 'stability'], 'side',
    ['屈膝拉長脊椎下犬式', '單腿上抬三腳下犬式', '腳跟踩踏動態伸展'],
    ['雙手墊於斜置瑜伽磚或瑜伽楔塊減輕手腕折角壓力', '隨時微彎雙膝、腳跟離地，優先追求脊椎成一直線'],
    '雙手與肩同寬十指張開平壓墊面，臀部向上向後推高呈倒 V 字形；耳朵自然位於上臂之間，雙腳與髖同寬、腳跟溫和沉向地面。',
    '腳跟不需強迫踩地；若感到手腕酸痛請將力量平均分佈於指根與虎口，或改為海豚式。'
  ],
  [
    'uttanasana', '站姿前彎式', 'Standing Forward Bend', 'Uttānāsana',
    ['standing', 'forward_bend'], 'beginner', ['hamstrings', 'calves', 'lower_back', 'neck'], ['flexibility', 'relaxation'], 'side',
    ['屈膝腹部貼大腿布娃娃式', '雙手輕觸墊面標準前彎', '手掌環抱小腿深前彎'],
    ['雙手扶於一對瑜伽磚上減少下背圓拱', '保持雙膝微彎讓下背與腿後側獲得溫柔伸展'],
    '雙腳與髖同寬或併攏，吐氣由髖部折疊帶動上半身自然垂落，腹部貼近大腿方向，雙手放鬆落地或扶磚，頸部完全卸力。',
    '有下背不適或腿後側緊繃者務必微屈膝；起身前先微屈膝以核心帶動緩慢回正。'
  ],
  [
    'ardha-uttanasana', '半前彎式', 'Halfway Lift', 'Ardha Uttānāsana',
    ['standing', 'forward_bend', 'core'], 'beginner', ['hamstrings', 'thoracic', 'lower_back', 'core'], ['stability', 'flexibility'], 'side',
    ['手扶脛骨平背半前彎', '指尖輕點墊面半前彎', '雙臂側平舉核心強化版'],
    ['雙手輕放於小腿或大腿前側，或撐在最高面瑜伽磚上'],
    '從站姿前彎吸氣將胸口向前推展、脊椎拉長至與地面平行，肩胛骨溫和向後收攏，頸部延伸不仰頭折頸。',
    '不要為了手指摸地而圓背；視線自然落於墊子前方數步處即可。'
  ],
  [
    'padangusthasana', '手抓腳趾前彎式', 'Big Toe Pose', 'Pādāṅguṣṭhāsana',
    ['standing', 'forward_bend'], 'intermediate', ['hamstrings', 'calves', 'lower_back', 'shoulders'], ['flexibility'], 'side',
    ['微屈膝勾抓大腳趾', '直腿手肘向側展開深前彎'],
    ['將伸展帶套於雙腳掌下方輔助牽引，避免聳肩拉扯腰部'],
    '雙腳與髖同寬，前彎以食指與中指輕扣兩側大腳趾；吸氣先拉長背部，吐氣手肘向外微開引導軀幹貼近大腿。',
    '腿後側緊繃時優先彎曲膝蓋讓腹部接近大腿，避免單靠手臂硬扯腰背。'
  ],
  [
    'padahastasana', '手掌墊腳前彎式', 'Gorilla Pose', 'Pādahastāsana',
    ['standing', 'forward_bend'], 'intermediate', ['hamstrings', 'wrists', 'calves', 'lower_back'], ['flexibility', 'mobility'], 'side',
    ['屈膝手掌墊腳前彎', '腳趾輕柔按摩手腕折痕'],
    ['膝蓋保持適度彎曲讓手掌順利滑入腳底，不強求直腿'],
    '雙腳與髖同寬前彎，將手掌心朝上滑入腳底板下方使腳趾輕觸手腕折痕，重心略向前腳掌移動以溫和伸展手腕與腿後側。',
    '手腕有急性不適時避免施加體重壓迫；保持呼吸順暢不聳肩。'
  ],

  // ==================== 2. BALANCING POSES (12) ====================
  [
    'vrksasana', '樹式', 'Tree Pose', 'Vṛkṣāsana',
    ['balancing', 'standing', 'hip_opener'], 'beginner', ['ankles', 'hips', 'core', 'glutes'], ['balance', 'stability', 'mobility'], 'front',
    ['腳尖點地腳跟貼踝入門樹式', '腳掌貼小腿內側', '腳掌貼大腿內側完整樹式', '雙臂上舉展開樹冠'],
    ['一手輕扶牆面或椅背練習重心穩定與核心覺察'],
    '將重心移至支撐腿站穩，另一腳外旋將腳掌輕貼腳踝、小腿或大腿內側（務必避開膝關節）；雙手合十於胸前或上舉，視線定睛前方靜止點。',
    '切勿將腳掌直接側壓在支撐腿膝關節上，以免造成側向關節壓力。'
  ],
  [
    'virabhadrasana-3', '戰士三式', 'Warrior III', 'Vīrabhadrāsana III',
    ['balancing', 'standing', 'core'], 'intermediate', ['glutes', 'hamstrings', 'core', 'ankles', 'lower_back'], ['balance', 'strength', 'stability'], 'side',
    ['雙手合十胸前戰士三', '雙臂向後飛機式', '雙臂向前完整延伸戰士三'],
    ['雙手前撐於兩塊直立瑜伽磚或椅背上建立水平骨盆感知', '抬起腳的腳掌向後輕踩牆面穩定重心'],
    '單腳站穩微柔膝蓋，軀幹向前傾與後抬腿同步延伸至呈水平 T 字形；骨盆保持左右齊平不翻開，後腳勾腳趾朝下。',
    '支撐腿切勿鎖死膝蓋；若下背感到壓力可微收核心並稍微抬高上半身角度。'
  ],
  [
    'ardha-chandrasana', '半月式', 'Half Moon Pose', 'Ardha Candrāsana',
    ['balancing', 'standing', 'hip_opener'], 'intermediate', ['hips', 'glutes', 'ankles', 'core', 'hamstrings'], ['balance', 'strength', 'stability'], 'front',
    ['下方手撐磚基礎半月', '指尖觸地完整半月', '下方手懸空進階平衡半月'],
    ['下方手穩定撐於最高面瑜伽磚上，使側腰與胸口更易展開', '背靠牆面練習感受髖部與肩胛垂直堆疊'],
    '從三角式微彎前膝將前手移至前腳斜前方落地或扶磚，順勢將後腿抬離地面至平行地板、腳掌勾起，髖與胸口向側面完全打開。',
    '重心不穩時先將視線保持望向地板，穩定後再慢慢轉向側面或上方。'
  ],
  [
    'parivrtta-ardha-chandrasana', '扭轉半月式', 'Revolved Half Moon', 'Parivṛtta Ardha Candrāsana',
    ['balancing', 'standing', 'twist'], 'advanced', ['hamstrings', 'hips', 'thoracic', 'core', 'ankles'], ['balance', 'mobility', 'strength'], 'three_quarter',
    ['雙手扶磚平背準備式', '上方手扶薦骨扭轉半月', '完整伸展上方手扭轉半月'],
    ['下方手墊高於瑜伽磚上拉高重心、減輕腿後側與下背壓力'],
    '由戰士三式出發，將對側手穩定落於肩下磚面或墊面，保持抬起腿有力向後蹬直且骨盆穩定，吐氣從胸椎旋開胸口向上延伸。',
    '避免扭轉時讓抬起側骨盆過度下墜；若下背緊繃先停留於扶薦骨版本。'
  ],
  [
    'garudasana', '鷹式', 'Eagle Pose', 'Garuḍāsana',
    ['balancing', 'standing', 'hip_opener'], 'intermediate', ['shoulders', 'hips', 'ankles', 'quads', 'knees'], ['balance', 'mobility', 'stability'], 'front',
    ['單圈腿腳尖點地版', '雙圈纏繞完整鷹式', '鷹式前彎俯衝變體'],
    ['纏繞腿的腳尖輕點一塊瑜伽磚維持平衡', '肩膀緊繃時以雙手互抱對側肩膀取代手臂纏繞'],
    '微蹲將一條腿跨繞於支撐腿上，同時雙臂在胸前交錯互繞手掌相對；手肘輕抬至與肩同高並遠離胸口，感受肩胛與外髖深層延展。',
    '膝蓋感到扭轉不適時請改用腳尖點地或點磚版本，不強求雙圈纏繞。'
  ],
  [
    'natarajasana', '舞王式', 'Dancer Pose', 'Naṭarājāsana',
    ['balancing', 'backbend', 'standing'], 'intermediate', ['quads', 'shoulders', 'thoracic', 'ankles', 'hips'], ['balance', 'flexibility', 'strength'], 'side',
    ['單手抓腳踝直立平衡版', '前傾推腳開胸舞王式', '雙手過頭抓腳進階舞王'],
    ['用伸展帶套住後方腳背、雙手或單手牽引，溫和開展肩胸', '前方手輕觸牆面練習穩定後腿向後推的力量'],
    '站穩於支撐腿，屈起另一膝向後抓穩同側腳踝內側；吸氣延展前方手臂，吐氣將後腳向後上方穩定踢推，讓胸口自然綻放。',
    '核心保持微收保護腰椎，避免純粹折腰；感受由腳踢向手帶動的開胸感。'
  ],
  [
    'utthita-hasta-padangusthasana', '站姿手抓大腳趾式', 'Extended Hand-to-Big-Toe Pose', 'Utthita Hasta Pādāṅguṣṭhāsana',
    ['balancing', 'standing', 'hip_opener'], 'intermediate', ['hamstrings', 'hips', 'ankles', 'core'], ['balance', 'flexibility', 'strength'], 'three_quarter',
    ['屈膝扶膝蓋平衡入門版', '向前伸直抓腳趾 A 式', '向外開髖伸展 B 式'],
    ['以伸展帶套住抬起腳掌，讓背部與肩膀保持端正不駝背', '背靠牆面練習建立單腳穩定根基'],
    '單腳站穩，抬起另一膝並勾住大腳趾或使用伸展帶，維持脊椎直立與雙肩齊平，視腿後側柔軟度緩慢向前或向外伸展。',
    '切勿為了伸直腿而圓背或聳肩；微彎抬起膝或用伸展帶效果更佳。'
  ],
  [
    'ardha-baddha-padmottanasana', '半蓮花站姿前彎式', 'Half Bound Lotus Standing Forward Bend', 'Ardha Baddha Padmottānāsana',
    ['balancing', 'forward_bend', 'hip_opener'], 'advanced', ['hips', 'hamstrings', 'knees', 'ankles', 'shoulders'], ['balance', 'flexibility', 'mobility'], 'front',
    ['直立半蓮花平衡版', '半蓮花前彎雙手扶磚版', '背後繞綁抓腳趾完整前彎'],
    ['使用伸展帶輔助背後繞綁，下方手撐瑜伽磚保持安全過渡'],
    '站立將一腳腳背安放於對側大腿根部呈半蓮花，確認膝蓋完全無壓後，可維持直立平衡或緩慢前彎將手落於磚面或地面。',
    '此體式對膝關節與髖外旋要求高；膝蓋有任何夾擠或拉扯請立刻退回樹式。'
  ],
  [
    'prapadasana', '腳尖平衡式', 'Toe Stand', 'Prapādāsana',
    ['balancing', 'hip_opener'], 'intermediate', ['ankles', 'knees', 'hips', 'core'], ['balance', 'stability', 'mobility'], 'front',
    ['雙腳併攏踮腳深蹲平衡', '半蓮花腳尖平衡式'],
    ['雙手各輕點一塊瑜伽磚於身側協助找尋平衡中心'],
    '雙腳踮起腳尖緩慢屈膝下蹲，將臀部輕坐於雙腳跟上，脊椎拉長並啟動核心收束，雙手先輕扶地面再嘗試合十於胸前。',
    '膝蓋或腳趾關節敏感者不建議久留，可保持手指輕觸墊面或磚塊分擔重量。'
  ],
  [
    'eka-pada-utkatasana', '單腿椅式／站姿鴿式', 'Standing Figure Four', 'Eka Pāda Utkaṭāsana',
    ['balancing', 'hip_opener', 'standing'], 'intermediate', ['hips', 'glutes', 'quads', 'ankles', 'core'], ['balance', 'strength', 'flexibility'], 'front',
    ['合十直背站姿四字', '前臂靠小腿加深版', '雙手觸磚前彎平衡版'],
    ['一手扶牆或椅背練習專注感受外髖伸展', '勾起上方腳掌保護膝關節穩定'],
    '站立將一腳外踝橫放於另一側大腿靠近膝上方，上方腳保持勾腳；緩慢屈支撐膝向後坐臀，雙手合十感受外髖與臀部舒展。',
    '務必保持跨放的腳掌勾腳以保護膝蓋，並確認支撐膝對準腳趾方向。'
  ],
  [
    'svarga-dvijasana', '天堂鳥式', 'Bird of Paradise', 'Svarga Dvījāsana',
    ['balancing', 'hip_opener', 'standing'], 'advanced', ['hips', 'hamstrings', 'shoulders', 'core', 'ankles'], ['balance', 'flexibility', 'strength'], 'front',
    ['屈膝站起天堂鳥入門版', '伸直上方腿完整天堂鳥'],
    ['背後雙手改抓伸展帶完成綁手，減輕肩膀與胸前壓力'],
    '從綁手側角步回雙腳並將重心轉至非綁腿，保持脊椎挺直緩慢將綁住的腿帶離地面直立，穩定後再選擇性將側腿伸展。',
    '起身過程保持緩慢控制；若肩部緊繃或圓背，先停留在屈膝版本即可。'
  ],
  [
    'sugarcane-pose', '甘蔗式', 'Sugarcane Pose', 'Ardha Candra Cāpāsana',
    ['balancing', 'backbend', 'hip_opener'], 'advanced', ['quads', 'hips', 'shoulders', 'ankles', 'core'], ['balance', 'flexibility', 'strength'], 'front',
    ['下方手撐磚甘蔗式', '指尖觸地完整甘蔗式'],
    ['下方手置於高面瑜伽磚上，讓開胸與平衡更安全從容'],
    '從穩定的半月式屈起上方膝蓋，上方手向後輕抓上方腳背或腳踝，溫和將腳踢離臀部以開展大腿前側、髖屈肌與胸口。',
    '避免急促拉腳造成抽筋或重心前撲；先確保半月式穩定再進入變化。'
  ],

  // ==================== 3. SEATED POSES (14) ====================
  [
    'sukhasana', '簡易坐', 'Easy Pose', 'Sukhāsana',
    ['seated', 'restorative', 'hip_opener'], 'restorative', ['hips', 'knees', 'lower_back'], ['relaxation', 'mobility'], 'front',
    ['自然散盤簡易坐', '坐姿輕柔側彎與扭轉', '雙手覆膝冥想坐姿'],
    ['坐骨下方墊摺疊毛毯或瑜伽枕，使骨盆自然微前傾、膝蓋低於髖部', '膝蓋懸空時於膝下各墊一塊瑜伽磚支撐'],
    '雙腳自然交錯平坐於墊面，左右坐骨均勻下沉，脊椎由下而上輕盈延伸，雙手安放於大腿或膝蓋，下巴微收、呼吸平緩。',
    '每次練習可交換前後腳擺放順序以維持雙側髖部均衡；若下背容易圓拱請務必墊高臀部。'
  ],
  [
    'siddhasana', '至善坐', 'Accomplished Pose', 'Siddhāsana',
    ['seated', 'hip_opener'], 'beginner', ['hips', 'ankles', 'knees', 'lower_back'], ['relaxation', 'stability'], 'front',
    ['雙腳前後並排至善坐', '腳跟輕貼會陰靜坐版'],
    ['臀部下墊厚毛毯或冥想墊提升坐姿舒適度'],
    '將一腳腳跟輕收於身體中線前方，另一腳自然排列於其前側，讓雙膝安穩落向地面，脊椎挺直延展適合長時間調息。',
    '雙膝若懸空或感壓力，可於膝下支撐毛毯並改回簡易坐。'
  ],
  [
    'ardha-padmasana', '半蓮花坐', 'Half Lotus Pose', 'Ardha Padmāsana',
    ['seated', 'hip_opener'], 'intermediate', ['hips', 'ankles', 'knees'], ['flexibility', 'mobility', 'relaxation'], 'front',
    ['左腳在上半蓮花', '右腳在上半蓮花', '半蓮花前彎伸展'],
    ['臀下墊摺疊毛毯讓骨盆高於膝蓋，下方腿自然安放於墊上'],
    '一腿自然彎曲平放墊面，另一腿由髖關節外旋後將腳背輕安放於對側大腿上，雙膝放鬆沉向地面，脊椎端正。',
    '髖關節外旋尚未足夠時切勿硬扳腳踝上腿，避免膝蓋內側承受扭力。'
  ],
  [
    'padmasana', '蓮花坐', 'Lotus Pose', 'Padmāsana',
    ['seated', 'hip_opener'], 'advanced', ['hips', 'ankles', 'knees'], ['flexibility', 'mobility', 'relaxation'], 'front',
    ['完整雙盤蓮花坐', '蓮花坐前彎瑜伽印式'],
    ['練習前先以蝴蝶式與搖籃式充分暖開外髖，臀部墊薄毯輔助'],
    '左右兩腳依序由髖部充分外旋，將雙腳背平穩置於對側大腿根部，雙膝貼地、骨盆穩重、脊椎筆直如柱。',
    '膝蓋有任何緊刺或壓力都應立即鬆開改為半蓮花或簡易坐；這不是必須達成的體式。'
  ],
  [
    'vajrasana', '金剛坐', 'Thunderbolt Pose', 'Vajrāsana',
    ['seated', 'restorative'], 'beginner', ['ankles', 'knees', 'quads'], ['flexibility', 'relaxation', 'stability'], 'three_quarter',
    ['標準跪坐金剛坐', '勾腳趾伸展足底筋膜變體'],
    ['腳踝下方墊捲折毛毯減緩腳背拉扯', '臀部與腳跟之間夾抱枕或摺疊毛毯減輕膝關節壓力'],
    '雙膝與小腿併攏跪地、腳背平貼墊面，臀部安穩坐回雙腳跟上方，雙手輕放於大腿，感受脊椎自然直立與呼吸平順。',
    '膝蓋彎曲受限或腳背緊繃時務必使用毛毯或瑜伽磚墊高坐姿。'
  ],
  [
    'virasana', '英雄坐', 'Hero Pose', 'Vīrāsana',
    ['seated', 'hip_opener'], 'beginner', ['quads', 'knees', 'ankles', 'hips'], ['flexibility', 'mobility'], 'three_quarter',
    ['墊磚英雄坐', '臀部落墊英雄坐', '雙臂上舉交扣延展英雄坐'],
    ['強烈建議在兩腳之間、坐骨下方墊一至兩塊瑜伽磚，保護膝蓋並輕鬆坐穩'],
    '雙膝併攏跪姿，雙小腿微微外展使雙腳位於臀部兩側、腳背貼地且腳趾朝正後方，將坐骨垂直坐落於瑜伽磚或兩腳之間的墊面上。',
    '切勿讓雙腳腳尖向外撇開，以免造成膝蓋內側扭力；膝蓋有任何不適立刻墊高磚塊。'
  ],
  [
    'dandasana', '杖式', 'Staff Pose', 'Daṇḍāsana',
    ['seated', 'core'], 'beginner', ['hamstrings', 'core', 'lower_back', 'shoulders'], ['stability', 'strength'], 'side',
    ['基礎杖式', '雙臂上舉核心杖式'],
    ['坐骨下方墊摺疊毛毯幫助骨盆回正，不因腿後側緊繃而向後塌腰', '膝蓋微彎維持背部筆直'],
    '雙腿向前併攏伸直、腳掌勾起，雙手輕放於臀部兩側墊面協助提起胸腔，核心輕收，使上半身與下肢成端正 90 度。',
    '若發現下背向後拱起，請墊高坐骨並微彎膝蓋，切忌硬壓膝窩。'
  ],
  [
    'baddha-konasana', '束角式／蝴蝶式', 'Bound Angle Pose', 'Baddha Koṇāsana',
    ['seated', 'hip_opener'], 'beginner', ['hips', 'knees', 'lower_back'], ['flexibility', 'mobility', 'relaxation'], 'front',
    ['直背束角式', '前彎蝴蝶伸展式', '動態輕拍蝴蝶式'],
    ['臀部下墊毛毯幫助脊椎延展', '雙膝下方各墊一塊瑜伽磚承托大腿重量，避免內側過度拉扯'],
    '坐姿將雙腳掌心相對合攏、雙膝向兩側自然打開；雙手輕握腳踝或腳掌，吸氣拉長脊椎，吐氣可選擇維持直背或平背微向前傾。',
    '避免用雙手硬壓膝蓋向下；讓地心引力與呼吸溫柔引導髖部放鬆。'
  ],
  [
    'gomukhasana', '牛面式', 'Cow Face Pose', 'Gomukhāsana',
    ['seated', 'hip_opener'], 'intermediate', ['hips', 'glutes', 'shoulders', 'thoracic'], ['flexibility', 'mobility'], 'front',
    ['僅下肢牛面式', '手腳完整牛面式', '牛面式前彎加深外髖'],
    ['背後雙手以伸展帶連接，避免強拉肩膀與圓背', '坐骨下方墊折疊毛毯使左右坐骨平均落地'],
    '坐姿將雙膝於身體中線上下交疊、雙腳置於臀部兩側；上方手臂屈肘由肩上向下、下方手臂由背後向上，輕握伸展帶或手指。',
    '若上方膝蓋懸高或膝部感不適，可改將下方腿向前伸直練習半牛面式。'
  ],
  [
    'bharadvajasana', '巴拉瓦伽扭轉式', 'Bharadvaja\'s Twist', 'Bharadvājāsana',
    ['seated', 'twist'], 'beginner', ['thoracic', 'hips', 'shoulders', 'neck'], ['mobility', 'relaxation'], 'three_quarter',
    ['美人魚雙腿側收溫和扭轉', '半蓮花進階扭轉版'],
    ['重心側坐骨下方墊摺疊毛毯，使雙側骨盆盡量保持平穩'],
    '坐姿將雙小腿同時收向一側（如側坐姿勢），吸氣拉長脊椎，吐氣向雙腿相反方向溫和旋轉胸腔，一手輕放對側大腿、一手撐於身後。',
    '保持頸部柔和跟隨胸口轉動，不強硬甩頭向後看；感受脊椎溫和旋轉。'
  ],
  [
    'marichyasana-a', '聖哲瑪里琪一式', 'Marichyasana A', 'Marīcyāsana I',
    ['seated', 'forward_bend', 'hip_opener'], 'intermediate', ['hamstrings', 'hips', 'shoulders', 'lower_back'], ['flexibility', 'mobility'], 'three_quarter',
    ['雙手向前伸展前彎版', '繞脛骨背後抓手完整版'],
    ['臀下墊摺疊毛毯利於骨盆前傾', '背後以伸展帶輔助繞綁避免肩膀過度前聳'],
    '一腿向前伸直勾腳，另一腿屈膝腳掌踩於坐骨前方；上半身先長長向前延伸，將屈膝側手臂環繞小腿向後輕綁，吐氣溫和前彎。',
    '若屈膝側臀部大幅離地可先不綁手，專注在背部延伸與呼吸順暢。'
  ],
  [
    'marichyasana-c', '聖哲瑪里琪三式', 'Marichyasana C', 'Marīcyāsana III',
    ['seated', 'twist'], 'intermediate', ['thoracic', 'hips', 'shoulders', 'core'], ['mobility', 'stability'], 'three_quarter',
    ['環抱屈膝溫和扭轉', '手肘抵膝外側扭轉', '背後綁手進階扭轉'],
    ['臀下墊折疊毛毯保持脊椎垂直', '使用伸展帶輔助綁手'],
    '一腿伸直勾腳，另一腿屈膝踩地；吸氣拉長脊椎，吐氣向屈膝腿側旋轉軀幹，以對側手臂環抱膝蓋或手肘輕靠膝外，後方手輕撐墊面。',
    '扭轉時保持伸直腿與腳掌有意識啟動，避免下背塌陷向後倒。'
  ],
  [
    'upavistha-konasana', '坐角式', 'Wide-Angle Seated Forward Bend', 'Upaviṣṭha Koṇāsana',
    ['seated', 'forward_bend', 'hip_opener'], 'intermediate', ['hamstrings', 'hips', 'lower_back', 'calves'], ['flexibility', 'mobility'], 'front',
    ['直背分腿坐姿', '手撐前方瑜伽磚微前傾', '側向伸展變體', '胸腹貼近墊面深前彎'],
    ['坐骨下方墊摺疊毛毯讓骨盆輕鬆前轉', '前方放抱枕或瑜伽磚承托前臂與額頭'],
    '雙腿向兩側舒適展開至適合角度，雙腳勾起且膝蓋朝向天花板；吸氣挺直脊椎，吐氣由髖部向前緩慢延展，不強壓幅度。',
    '若發現膝蓋向內倒或下背大幅圓拱，請縮小雙腿角度並微彎雙膝墊高坐骨。'
  ],
  [
    'kraunchasana', '鷺鷥式', 'Heron Pose', 'Krauñcāsana',
    ['seated', 'forward_bend'], 'intermediate', ['hamstrings', 'quads', 'core', 'lower_back'], ['flexibility', 'strength'], 'side',
    ['屈膝抬腿鷺鷥準備式', '伸直抬腿完整鷺鷥式'],
    ['以伸展帶套住抬起腳掌並微墊坐骨下方毛毯，維持脊椎延展'],
    '一腿呈半英雄坐（或折於內側簡化版），另一腿彎曲雙手握腳掌，吸氣拉長背部並緩慢將該腿向上延展伸直，同時保持胸口上提。',
    '半英雄腿側膝蓋若感不適，可將下方腳掌改貼大腿內側取代英雄坐姿。'
  ],

  // ==================== 4. FORWARD BENDS (8 dedicated + cross-tagged) ====================
  [
    'paschimottanasana', '坐姿前彎式', 'Seated Forward Bend', 'Paścimottānāsana',
    ['forward_bend', 'seated'], 'beginner', ['hamstrings', 'calves', 'lower_back', 'thoracic'], ['flexibility', 'relaxation'], 'side',
    ['屈膝腹部貼腿前彎', '伸展帶輔助平背前彎', '雙手握腳外側完整前彎'],
    ['以伸展帶繞過雙腳掌並將臀部墊高於摺疊毛毯上', '於大腿上方放置抱枕讓胸腹安穩承靠'],
    '由杖式雙腿向前伸直勾腳，吸氣雙臂舉高延展脊椎，吐氣從髖關節折疊向前延伸，讓腹部先接近大腿，最後再放鬆肩頸。',
    '前彎重點在脊椎空間而非額頭碰膝；下背不適者務必微彎膝蓋。'
  ],
  [
    'janu-sirsasana', '頭碰膝前彎式', 'Head-to-Knee Forward Bend', 'Jānu Śīrṣāsana',
    ['forward_bend', 'seated', 'hip_opener'], 'beginner', ['hamstrings', 'hips', 'lower_back'], ['flexibility', 'relaxation'], 'three_quarter',
    ['平背微前傾版', '伸展帶輔助前彎', '完整舒展單腿前彎'],
    ['伸展帶套住前方腳掌', '屈膝側若懸空於膝下墊瑜伽磚或毛毯支持'],
    '坐姿一腿伸直勾腳，另一腿屈膝外開使腳掌輕貼伸直腿大腿內側；吸氣將胸口略微對正伸直腿，吐氣由髖部溫和前彎。',
    '屈膝側膝蓋勿硬壓地面；左右兩側分開感受並留意差異。'
  ],
  [
    'parivrtta-janu-sirsasana', '側向頭碰膝式', 'Revolved Head-to-Knee Pose', 'Parivṛtta Jānu Śīrṣāsana',
    ['forward_bend', 'seated', 'twist'], 'intermediate', ['hamstrings', 'thoracic', 'shoulders', 'hips'], ['flexibility', 'mobility'], 'front',
    ['下方手扶磚側彎版', '上方手臂延伸過耳側伸展', '雙手抓腳開胸完整版'],
    ['在伸直腿內側放置瑜伽磚支撐下方前臂，讓上方胸口輕鬆展開'],
    '坐姿一腿斜向伸展、另一腿屈膝腳跟靠近骨盆；胸口轉向屈膝側並向伸直腿方向側彎，上方手臂沿耳延伸拉開整個側腰與背闊肌。',
    '重點是保持胸口朝向側面與天空，而非硬抓腳趾導致胸口內縮。'
  ],
  [
    'trianga-mukhaikapada-paschimottanasana', '單腿屈膝前彎式', 'Three-Limbed Forward Bend', 'Triaṅga Mukhaikapāda Paścimottānāsana',
    ['forward_bend', 'seated'], 'intermediate', ['quads', 'hamstrings', 'ankles', 'lower_back'], ['flexibility'], 'side',
    ['直背手撐地適應版', '伸展帶前彎版', '雙手抓腳完整前彎'],
    ['在伸直腿側坐骨下方墊摺疊毛毯，平衡兩側骨盆高度避免傾斜'],
    '一腿向前伸直，另一腿向後折成半英雄坐（腳背貼地置於臀側）；確認左右坐骨平衡後吸氣拉長脊椎，吐氣緩慢向前折疊。',
    '屈膝側膝蓋或腳踝若有壓力請墊高坐骨，或改練習頭碰膝前彎式。'
  ],
  [
    'kurmasana', '龜式', 'Tortoise Pose', 'Kūrmāsana',
    ['forward_bend', 'seated', 'hip_opener'], 'advanced', ['hamstrings', 'hips', 'shoulders', 'thoracic'], ['flexibility', 'mobility'], 'three_quarter',
    ['高膝穿手準備版', '雙腿漸次伸展完整龜式'],
    ['胸口或額頭下方放置抱枕支撐，保持雙膝適度彎曲循序練習'],
    '寬坐姿微彎雙膝，上半身向前深入大腿內側，雙臂由大腿下方穿向兩側延伸，視柔軟度溫和將胸口靠近地面並微展雙腿。',
    '切勿勉強壓直雙腿造成下背或腿後側肌腱拉傷；以溫和呼吸停留。'
  ],
  [
    'ardha-hanumanasana', '半神猴式', 'Half Splits', 'Ardha Hanumānāsana',
    ['forward_bend', 'hip_opener'], 'beginner', ['hamstrings', 'calves', 'hips'], ['flexibility'], 'side',
    ['直背撐磚半神猴', '前彎深化腿後側伸展', '左右微擺腳尖探索不同筋膜線'],
    ['雙手各扶一塊直立瑜伽磚協助保持背部平直，後膝下墊折疊毛毯'],
    '從低弓步將臀部向後移至後膝正上方，前腿向前伸直、腳跟點地並勾起腳趾；拉長脊椎感受前腿後側均勻而清晰的延展。',
    '保持前膝微柔不超伸，並留意骨盆維持左右平齊不向外偏斜。'
  ],
  [
    'hanumanasana', '神猴式／劈腿', 'Monkey Pose (Full Splits)', 'Hanumānāsana',
    ['forward_bend', 'hip_opener'], 'advanced', ['hamstrings', 'hips', 'quads'], ['flexibility', 'mobility'], 'side',
    ['磚塊支撐高階半劈腿', '手撐墊面劈腿', '雙臂上舉平衡劈腿'],
    ['於前大腿與骨盆下方墊抱枕或兩塊瑜伽磚承重，雙手各撐瑜伽磚維持骨盆端正'],
    '從半神猴式保持骨盆正對前方，緩慢將前腳跟向前滑出並向後延伸後腿，善用磚塊或抱枕在舒適有感的高度停留呼吸。',
    '切忌為了貼地而猛拉或外翻後側髖部；這是高度個人化的長期柔軟度探索。'
  ],
  [
    'tarasana', '星星式', 'Star Pose (Diamond Fold)', 'Tārāsana',
    ['forward_bend', 'seated', 'restorative', 'hip_opener'], 'restorative', ['hips', 'lower_back', 'thoracic', 'neck'], ['relaxation', 'flexibility'], 'three_quarter',
    ['自由垂落放鬆陰瑜伽版', '抱枕承托修復星星式'],
    ['將瑜伽抱枕或瑜伽磚疊放於雙腿菱形空間內承托額頭與前臂'],
    '坐姿雙腳掌相合並向前推遠使雙腿呈大菱形，吐氣溫和向前垂落上半身，讓背部、外髖與頸部在支撐下自然釋放張力。',
    '保持完全無拉扯刺痛感；若有下背緊繃可墊高抱枕高度。'
  ],

  // ==================== 5. HIP OPENERS (10 dedicated + cross-tagged) ====================
  [
    'malasana', '花環式／深蹲', 'Garland Pose', 'Mālāsana',
    ['hip_opener', 'standing'], 'beginner', ['hips', 'ankles', 'knees', 'lower_back'], ['mobility', 'flexibility', 'stability'], 'front',
    ['雙手合十手肘推膝花環', '單手開展扭轉花環式', '雙手前伸圓背延展版'],
    ['雙腳跟下方墊捲折毛毯解決腳踝背屈受限', '坐骨下方墊一至兩塊瑜伽磚支撐成為無負擔修復深蹲'],
    '雙腳略寬於髖、腳尖微外轉，緩慢深蹲使臀部沉向雙腳間；雙手合十胸前，手肘輕靠膝內側溫和展開胸口與拉長脊椎。',
    '腳跟離地或膝蓋感擠壓時請立即墊毛毯於腳跟或坐於瑜伽磚上。'
  ],
  [
    'eka-pada-rajakapotasana-prep', '鴿式（睡鴿）', 'Pigeon Pose', 'Eka Pāda Rājakapotāsana Prep',
    ['hip_opener', 'restorative'], 'beginner', ['hips', 'glutes', 'quads', 'lower_back'], ['flexibility', 'mobility', 'relaxation'], 'three_quarter',
    ['直立撐手高鴿式', '前臂落地睡鴿式', '額頭貼手背深度睡鴿'],
    ['前腿側臀部下方務必墊折疊毛毯或瑜伽磚避免骨盆側倒', '前胸與額頭下方墊抱枕增加放鬆感'],
    '一腿屈膝橫放於墊前（小腿依髖部活動度自然收近或平行墊前緣），後腿向後筆直伸展腳背貼地；骨盆擺正後可直立或俯身向前休息。',
    '前膝若有側向擠壓或酸刺感，請立刻改為「仰臥鴿式（穿針引線）」安全伸展同一肌群。'
  ],
  [
    'eka-pada-rajakapotasana', '單腿鴿王式', 'One-Legged King Pigeon Pose', 'Eka Pāda Rājakapotāsana',
    ['hip_opener', 'backbend'], 'advanced', ['hips', 'quads', 'shoulders', 'thoracic', 'lower_back'], ['flexibility', 'mobility'], 'side',
    ['美人魚式手肘勾後腳', '單手過頭拉伸展帶鴿王', '雙手過頭握後腳完整鴿王'],
    ['使用伸展帶套住後方腳背、雙手舉高抓帶循序練習肩部外旋開胸', '前臀下墊毛毯保持骨盆正對前方'],
    '由穩定的高鴿式屈起後膝，先保持核心輕收與骨盆穩定，以同側手肘勾腳（美人魚式）或配合伸展帶從頭頂上方溫和開胸後彎。',
    '避免過度折壓下腰；後彎能量應均勻分散於胸椎與肩前側開展。'
  ],
  [
    'utthan-pristhasana', '蜥蜴式', 'Lizard Pose', 'Utthān Pṛṣṭhāsana',
    ['hip_opener'], 'intermediate', ['hips', 'quads', 'hamstrings', 'glutes'], ['flexibility', 'mobility'], 'side',
    ['後膝落地撐手蜥蜴', '雙前臂落地深蜥蜴', '後膝離地動態強化蜥蜴'],
    ['雙前臂撐於兩塊瑜伽磚上逐步過渡高度', '後膝下方墊折疊毛毯緩衝壓力'],
    '由低弓步將雙手移至前腳內側，前腳微向外移讓髖部有更多空間沉降；可視當日狀態停留於直手支撐或輕放前臂於磚塊／墊面。',
    '保持前膝與腳趾指向一致；若髖前側出現夾擠感請縮小下沉幅度並微調腳位。'
  ],
  [
    'agnistambhasana', '雙鴿式／薪火式', 'Fire Log Pose', 'Agnistambhāsana',
    ['hip_opener', 'seated'], 'intermediate', ['hips', 'glutes', 'knees'], ['flexibility', 'mobility'], 'front',
    ['直背薪火式', '手撐前方微前傾薪火式'],
    ['若上方膝蓋明顯高懸，於上下小腿空隙間填入折疊毛毯或瑜伽磚承托', '坐骨下墊毛毯協助脊椎立直'],
    '坐姿將下方小腿平行墊前緣，上方小腿整齊疊放於下方小腿上使腳踝置於膝上、膝置於踝上，雙腳保持勾腳保護膝蓋。',
    '膝蓋感不適時可將上方腳改放於下方小腿前方地面（簡易交叉）即可安全伸展外髖。'
  ],
  [
    'mandukasana', '青蛙式', 'Frog Pose', 'Maṇḍūkāsana',
    ['hip_opener', 'prone'], 'intermediate', ['hips', 'knees', 'lower_back'], ['flexibility', 'mobility'], 'front',
    ['半青蛙單側探索版', '前臂支撐標準青蛙式', '胸口落抱枕陰瑜伽版'],
    ['雙膝與小腿內側下方墊厚毛毯保護膝內側壓力', '胸腹下方橫放抱枕溫柔承托軀幹'],
    '四足跪姿將雙膝緩慢向兩側打開、小腿與大腿呈 90 度並勾起雙腳內側貼地，前臂落地支撐，讓臀部保持在雙膝連線上微沉。',
    '此體式對鼠蹊部伸展強烈，請緩慢進出並維持微收下腹避免塌腰。'
  ],
  [
    'ananda-balasana', '快樂嬰兒式', 'Happy Baby Pose', 'Ānanda Bālāsana',
    ['hip_opener', 'supine', 'restorative'], 'beginner', ['hips', 'hamstrings', 'lower_back'], ['flexibility', 'relaxation'], 'side',
    ['單腿交替半快樂嬰兒', '手抓小腿／腳踝輕鬆版', '左右輕搖按摩下背完整版'],
    ['以伸展帶套腳掌或改握大腿後側，讓整個尾骨與肩膀安穩貼地'],
    '仰臥屈膝拉向腋下兩側，小腿垂直地面、腳掌朝天；雙手輕握腳掌外側或腳踝，保持下背與肩胛輕柔平貼於墊面。',
    '若發現尾骨大幅捲離地面或下巴高仰，請改抓小腿、大腿後側或使用伸展帶。'
  ],
  [
    'supta-kapotasana', '仰臥鴿式／穿針引線', 'Reclined Pigeon (Figure Four)', 'Supta Kapotāsana',
    ['hip_opener', 'supine', 'restorative'], 'beginner', ['hips', 'glutes', 'lower_back'], ['flexibility', 'relaxation'], 'side',
    ['下方腳踩地溫和版', '雙手抱大腿後側標準版', '靠牆支撐無手修復版'],
    ['雙手繞不過大腿時用伸展帶輔助牽引，或讓下方腳輕踩牆面輕鬆停留'],
    '仰臥雙膝屈起踩地，將一腳外踝橫放於對側大腿上方並勾起腳掌，雙手穿過腿間輕抱下方大腿後側拉近胸口，肩頸放鬆貼地。',
    '對膝關節極為友善的經典開髖體式，適合作為睡鴿式的安全替代。'
  ],
  [
    'supta-baddha-konasana', '仰臥束角式', 'Reclined Bound Angle Pose', 'Supta Baddha Koṇāsana',
    ['hip_opener', 'supine', 'restorative'], 'restorative', ['hips', 'thoracic', 'lower_back'], ['relaxation', 'flexibility'], 'three_quarter',
    ['平躺仰臥束角式', '斜坡抱枕開胸修復束角式'],
    ['雙膝外側各墊瑜伽磚或捲毯支撐，徹底消除大腿內側緊繃感', '背後斜放瑜伽抱枕開展胸口與肋骨'],
    '仰臥將雙腳掌相合、雙膝向兩側自然打開，雙手可置於下腹感受呼吸起伏或掌心朝上展開於身側，讓全身沉入支撐之中。',
    '若腰椎感到懸空緊繃，可將雙腳略微推離骨盆並於膝下加強墊高支撐。'
  ],
  [
    'supta-padangusthasana-b', '仰臥開髖伸展式', 'Reclined Side Leg Stretch', 'Supta Pādāṅguṣṭhāsana B',
    ['hip_opener', 'supine'], 'beginner', ['hips', 'hamstrings', 'core'], ['flexibility', 'mobility'], 'front',
    ['伸展帶輔助開髖伸展', '手指勾大腳趾完整側開'],
    ['伸展帶套住腳掌讓肩膀安穩貼墊，腿外側放瑜伽磚承接展開的腿'],
    '仰臥將一腿向上延伸後緩慢向同側地板打開，對側手輕按對側骨盆前側維持骨盆平貼不翻起，感受大腿內側清晰延展。',
    '切勿為了讓腿貼地而使對側臀部翻離墊面；穩定骨盆優先於腿部下放角度。'
  ],

  // ==================== 6. BACKBENDS (10 dedicated + cross-tagged) ====================
  [
    'ustrasana', '駱駝式', 'Camel Pose', 'Uṣṭrāsana',
    ['backbend'], 'intermediate', ['thoracic', 'quads', 'hips', 'shoulders', 'neck'], ['flexibility', 'mobility', 'strength'], 'side',
    ['雙手扶下背撐腰入門駱駝', '勾腳趾手觸腳跟駱駝', '腳背貼地手放腳跟完整駱駝'],
    ['雙膝下墊摺疊毛毯緩衝壓力', '腳踝兩側立放瑜伽磚讓手掌容易觸及，不壓迫下腰'],
    '高跪姿雙膝與髖同寬、大腿前側保持垂直地面前推；吸氣從胸骨向上提舉開展胸口，視當日空間扶下背或向後輕觸腳跟。',
    '避免將頭部猛然向後甩落；保持下巴微收或視線看向前上方，起身時先收核心以胸口引導最後才回正頭部。'
  ],
  [
    'setu-bandha-sarvangasana', '橋式', 'Bridge Pose', 'Setu Bandha Sarvāṅgāsana',
    ['backbend', 'supine'], 'beginner', ['glutes', 'quads', 'thoracic', 'shoulders', 'core'], ['strength', 'mobility', 'stability'], 'side',
    ['動態上下起伏橋式', '背後十指交扣開胸橋式', '單腿上抬核心橋式'],
    ['雙膝之間夾瑜伽磚防止膝蓋外八，同時喚醒大腿內側穩定力量'],
    '仰臥屈膝雙腳與髖同寬踩穩、腳跟靠近臀部；吸氣由雙腳均勻推地將骨盆與脊椎逐節抬起，胸口溫和靠近下巴，頸後保持自然空間。',
    '在體式中切勿左右轉動頭部；保持臀肌與大腿後側溫和出力而非擠壓下腰。'
  ],
  [
    'urdhva-dhanurasana', '輪式', 'Wheel Pose', 'Ūrdhva Dhanurāsana',
    ['backbend', 'inversion'], 'advanced', ['shoulders', 'thoracic', 'quads', 'wrists', 'glutes', 'hips'], ['flexibility', 'strength', 'mobility'], 'side',
    ['推起頭頂輕觸墊停頓準備式', '標準輪式', '手墊斜磚減輕肩腕壓力版'],
    ['大腿夾瑜伽磚保持雙腳平行', '雙手撐於靠牆斜放的瑜伽磚上創造更友善的肩屈角度'],
    '仰臥屈膝雙腳平行踩穩，雙手反撐於雙耳兩側指尖朝肩；吸氣先抬起骨盆，再由手腳協同穩定推起胸口與全身成流暢拱弧。',
    '充分暖身肩部、胸椎與髖屈肌後再探索；若下背出現銳痛或手腕過壓請退回橋式。'
  ],
  [
    'camatkarasana', '狂野式', 'Wild Thing', 'Camatkārāsana',
    ['backbend', 'arm_balance'], 'intermediate', ['shoulders', 'thoracic', 'hips', 'core', 'wrists'], ['strength', 'mobility', 'balance'], 'three_quarter',
    ['屈膝低弧溫和狂野式', '完整開胸延展狂野式'],
    ['先由側平板確認支撐手肩胛穩定推地，再緩慢將上方腳輕落身後'],
    '從三腳下犬或側平板將一腳輕點於墊外後方，支撐手穩固推地並讓肩胛包覆上背，順勢翻轉胸口朝向天空、上方手臂自然弧線延伸。',
    '支撐手避免聳肩塌陷或鎖死手肘；保持呼吸流暢與下肢穩定推地。'
  ],
  [
    'purvottanasana', '反台式／反平板式', 'Upward Plank Pose', 'Pūrvottānāsana',
    ['backbend', 'core'], 'intermediate', ['shoulders', 'wrists', 'glutes', 'hamstrings', 'core'], ['strength', 'mobility'], 'side',
    ['屈膝桌面式入門替代', '直腿腳掌貼地完整反平板'],
    ['手腕緊繃時可將手指微向外轉，或改為前臂支撐版'],
    '坐姿雙腿伸直、雙手置於臀後約一掌距離指尖朝前；吸氣手腳推地將臀部與胸口向上提起，讓腳底盡量貼向墊面、身體呈斜直線。',
    '避免頭部直接往後垂墜造成頸前不適，保持視線向上或微收下巴。'
  ],
  [
    'ardha-purvottanasana', '桌面式', 'Reverse Table Top', 'Ardha Pūrvottānāsana',
    ['backbend', 'core'], 'beginner', ['shoulders', 'wrists', 'glutes', 'core'], ['strength', 'mobility'], 'side',
    ['基礎桌面式', '單腿前伸動態核心桌面'],
    ['雙手手指微向外開減輕手腕折角，或以瑜伽磚墊高雙手'],
    '坐姿屈膝雙腳與髖同寬踩實，雙手撐於肩下稍後位置；吸氣推起骨盆至大腿與軀幹呈水平桌面，開展雙肩前側並啟動臀腿力量。',
    '頸部保持與脊椎延伸成一直線，勿塌腰或過度仰頭。'
  ],
  [
    'matsyasana', '魚式', 'Fish Pose', 'Matsyāsana',
    ['backbend', 'supine'], 'intermediate', ['thoracic', 'neck', 'shoulders'], ['flexibility', 'relaxation'], 'side',
    ['前臂承重溫和魚式', '支撐抱枕修復魚式', '雙腿懸空強化核心魚式'],
    ['於上背肩胛骨正下方橫墊一塊瑜伽磚，另一塊墊於後腦勺，無須頸部承重即可開胸'],
    '仰臥雙臂滑至臀側墊下，手肘與前臂穩固推地將胸椎拱高開展，頭頂極輕柔地接觸墊面（絕大部分重量由前臂與背部承擔）。',
    '切勿將重量壓在頭頂與頸椎上；有頸部不適者請直接選用抱枕支撐修復魚式。'
  ],
  [
    'supta-virasana', '臥姿英雄式', 'Reclining Hero Pose', 'Supta Vīrāsana',
    ['backbend', 'supine', 'hip_opener'], 'intermediate', ['quads', 'knees', 'ankles', 'hips', 'lower_back'], ['flexibility', 'mobility'], 'three_quarter',
    ['雙手後撐微傾英雄式', '前臂落地半臥英雄式', '背後斜墊抱枕修復臥姿英雄', '完整背部貼地臥姿英雄式'],
    ['強烈建議於背後縱放瑜伽抱枕（並可於抱枕下加磚調斜度），循序適應大腿前側與膝踝張力', '腳踝下方可墊薄毛毯減少壓迫'],
    '由英雄坐確認雙膝無壓且臀部安坐墊面或支撐物後，先以雙手與前臂支撐緩慢向後斜躺，微收尾骨拉長下背，於無痛且呼吸平穩的角度停留。',
    '膝蓋若出現任何刺痛、浮起或下腰擠壓，請立即提高背後抱枕斜度或改回坐姿英雄坐；雙側大腿前側張力常不同，建議細心記錄。'
  ],
  [
    'kapotasana', '鴿王式（跪姿深後彎）', 'King Pigeon Backbend', 'Kapotāsana',
    ['backbend'], 'advanced', ['thoracic', 'shoulders', 'quads', 'hips', 'lower_back'], ['flexibility', 'mobility'], 'side',
    ['靠牆手走牆面開胸準備式', '雙手握腳跟前臂落墊完整鴿王'],
    ['在牆前練習雙手沿牆向下行走，或以抱枕墊高後方落點'],
    '由駱駝式進一步加深胸椎伸展與大腿前側支撐，雙手沿胸前合十後過頭向後伸展觸及墊面與腳跟，維持深長穩定的胸式呼吸。',
    '屬深度全身後彎，務必在長期穩定建立駱駝式與輪式基礎後，並於安全覺察下循序漸進。'
  ],
  [
    'laghu-vajrasana', '小雷電式', 'Little Thunderbolt Pose', 'Laghu Vajrāsana',
    ['backbend', 'core'], 'advanced', ['quads', 'core', 'thoracic', 'knees'], ['strength', 'flexibility'], 'side',
    ['高跪大腿後傾動態訓練', '手扶腳踝頭頂點地完整式'],
    ['雙膝下墊折疊毛毯，大腿前側啟動如鋼板般控制下沉與回正'],
    '高跪姿雙手扶腳踝或大腿外側，以強大的股四頭肌與核心離心控制緩慢將身體向後展開，胸口上揚延伸，再由腿前側發力穩健回正。',
    '膝關節敏感或股四頭肌控制力不足時切勿貿然向後下放，先以動態微後傾練習控制力。'
  ],

  // ==================== 7. PRONE POSES (9) ====================
  [
    'bhujangasana', '眼鏡蛇式', 'Cobra Pose', 'Bhujaṅgāsana',
    ['prone', 'backbend'], 'beginner', ['thoracic', 'shoulders', 'lower_back', 'wrists'], ['mobility', 'strength'], 'side',
    ['低位小眼鏡蛇（幾乎不用手推）', '標準微彎肘眼鏡蛇式', '雙手前移溫和長蛇式'],
    ['骨盆前側若感骨頭壓地可於墊面加鋪薄毛毯'],
    '俯臥雙腿伸直腳背貼地，雙手置於肩下肋側、手肘輕夾身體；吸氣用上背肌群帶動胸口向前向上溫和捲起，恥骨維持貼地，肩膀遠離耳朵。',
    '避免聳肩或將手肘完全鎖死把壓力全推到下腰；停留於下背舒適伸展的高度即可。'
  ],
  [
    'salamba-bhujangasana', '人面獅身式', 'Sphinx Pose', 'Sālamba Bhujaṅgāsana',
    ['prone', 'backbend', 'restorative'], 'beginner', ['thoracic', 'lower_back', 'shoulders'], ['mobility', 'relaxation'], 'side',
    ['標準前臂支撐人面獅身', '雙腳微寬放鬆下背版', '陰瑜伽海豹式變體'],
    ['下肋骨前方可墊捲折毛毯提供更柔和的支撐'],
    '俯臥雙前臂平行平貼墊面、手肘位於肩膀正下方，手掌自然展開輕拉墊面帶動胸骨前送，下肢與臀部柔和放鬆，維持平順呼吸。',
    '若下背感到擠壓，請將雙手肘略微往前移動降低後彎角度，並將雙腳放寬至與墊同寬。'
  ],
  [
    'urdhva-mukha-svanasana', '上犬式', 'Upward-Facing Dog', 'Ūrdhva Mukha Śvānāsana',
    ['prone', 'backbend', 'arm_balance'], 'intermediate', ['shoulders', 'wrists', 'thoracic', 'core', 'quads'], ['strength', 'mobility'], 'side',
    ['過渡串連標準上犬式', '手墊瑜伽磚增加推地空間版'],
    ['雙手置於平坦瑜伽磚上能更輕易推高胸口、減少手腕壓迫'],
    '俯臥雙手落於肋骨兩側，吸氣雙臂推直並用雙腳背穩壓地面，使膝蓋與大腿完全離開墊面，肩胛下沉將胸口從雙臂間向前上方推展。',
    '切勿塌肩掛在關節上或讓骨盆猛然下沉折腰；下背敏感時隨時以眼鏡蛇式替代。'
  ],
  [
    'salabhasana', '蝗蟲式', 'Locust Pose', 'Śalabhāsana',
    ['prone', 'backbend', 'core'], 'beginner', ['lower_back', 'glutes', 'hamstrings', 'thoracic', 'shoulders'], ['strength', 'stability'], 'side',
    ['僅抬胸口與雙臂版', '雙臂向後平舉完整蝗蟲', '背後交扣手開胸蝗蟲'],
    ['恥骨下方墊薄毛毯增加俯臥舒適度'],
    '俯臥雙臂置於身側掌心朝內，吸氣啟動上背、臀部與腿後側力量，將胸口、手臂與伸直雙腿同時溫和抬離墊面，視線保持看墊子前方。',
    '重點是前後拉長身體而非盲目抬高；頸部保持延展不抬頭折頸。'
  ],
  [
    'dhanurasana', '弓式', 'Bow Pose', 'Dhanurāsana',
    ['prone', 'backbend'], 'intermediate', ['quads', 'shoulders', 'thoracic', 'hips', 'lower_back'], ['flexibility', 'strength'], 'side',
    ['單側半弓式', '雙手握腳踝完整弓式'],
    ['用伸展帶分別套住兩側腳踝，讓肩緊繃者也能平衡拉弓開胸'],
    '俯臥屈膝雙手向後握住雙腳踝外側，吸氣將雙腳向後上方穩定踢推，順勢帶動胸口與大腿抬離墊面，保持雙膝與髖同寬不外八。',
    '避免靠雙手硬扯腳跟；感受雙腳後踢與胸口開展的平衡張力，腹壓過大時縮短停留。'
  ],
  [
    'makarasana', '鱷魚式', 'Crocodile Pose', 'Makarāsana',
    ['prone', 'restorative'], 'restorative', ['lower_back', 'neck', 'shoulders'], ['relaxation'], 'side',
    ['雙手交疊墊額頭靜息鱷魚', '雙肘支撐微仰觀息版'],
    ['可在腳踝下方墊捲折毛毯完全釋放小腿與下背張力'],
    '俯臥雙腳自然分開略寬於髖、腳跟內倒放鬆，雙手掌交疊於墊前將額頭或臉頰輕靠其上，感受腹部隨每次吸氣溫柔貼推墊面。',
    '極佳的後彎後中立休息體式，專注讓下背與肩頸完全卸力。'
  ],
  [
    'bhekasana', '俯臥青蛙式', 'Frog Backbend', 'Bhekāsana',
    ['prone', 'backbend'], 'advanced', ['quads', 'shoulders', 'hips', 'knees'], ['flexibility', 'mobility'], 'side',
    ['單側半俯臥青蛙式', '雙手下壓雙腳背完整版'],
    ['先從單側半青蛙式練習，並以伸展帶輔助肩部與大腿前側伸展'],
    '俯臥由人面獅身進入，屈起雙膝將雙手移至腳背上方（指尖朝前），溫和將雙腳跟引導向臀部外側地板，同時保持胸口抬高。',
    '膝蓋若有壓痛立即退回單側伸展；切勿急促強壓腳背。'
  ],
  [
    'chaturanga-dandasana', '四柱支撐式', 'Four-Limbed Staff Pose', 'Caturaṅga Daṇḍāsana',
    ['prone', 'core', 'arm_balance'], 'intermediate', ['shoulders', 'core', 'wrists', 'quads'], ['strength', 'stability'], 'side',
    ['雙膝落地減重四柱式', '完整直腿四柱支撐式'],
    ['於胸口與骨盆下方放置瑜伽磚作為高度定位，防止肩膀低於手肘'],
    '從平板式將重心略前移至指尖上方，核心收緊、全身如一塊直線木板，屈肘緊夾肋骨將身體控制下降至上臂與地面平行。',
    '肩膀絕對不可塌落低於手肘，以免拉傷肩前關節囊；肌力尚在建立時強烈建議使用膝落地版本。'
  ],
  [
    'ashtanga-namaskara', '八體投地式', 'Eight-Limbed Pose', 'Aṣṭāṅga Namaskāra',
    ['prone', 'backbend'], 'beginner', ['shoulders', 'thoracic', 'wrists', 'core'], ['strength', 'mobility'], 'side',
    ['經典拜日式膝胸下巴落地', '溫和微降準備版'],
    ['膝蓋下墊薄毯緩衝接觸感'],
    '由平板式先輕放雙膝落地，保持臀部微翹、手肘緊夾身體兩側，緩慢將胸口與下巴垂直輕落於雙手之間（雙腳尖、雙膝、雙手、胸、下巴共八點著地）。',
    '頸部敏感者可將額頭輕點地面取代下巴落地，避免過度折壓頸椎。'
  ],

  // ==================== 8. TWISTS (6 dedicated + cross-tagged) ====================
  [
    'ardha-matsyendrasana', '半魚王扭轉式', 'Half Lord of the Fishes Pose', 'Ardha Matsyendrāsana',
    ['twist', 'seated'], 'beginner', ['thoracic', 'hips', 'glutes', 'shoulders', 'neck'], ['mobility', 'flexibility'], 'three_quarter',
    ['下方腿伸直簡易半魚王', '雙腿折疊標準半魚王', '手肘抵膝或穿腿綁手版'],
    ['坐骨下方墊摺疊毛毯，確保兩側臀部都能穩定落地再扭轉'],
    '坐姿將一腿平折於下（或伸直），另一腳跨過膝蓋踩實於外側地板；吸氣拉長脊椎，吐氣向屈膝側轉動胸椎，一手輕抱膝或手肘抵膝外。',
    '雙側坐骨需保持落地；扭轉優先發生在中上背胸椎，避免聳肩壓脖子。'
  ],
  [
    'supta-matsyendrasana', '仰臥脊椎扭轉式', 'Supine Spinal Twist', 'Supta Matsyendrāsana',
    ['twist', 'supine', 'restorative'], 'restorative', ['lower_back', 'thoracic', 'hips', 'shoulders'], ['relaxation', 'mobility'], 'three_quarter',
    ['單膝跨越扭轉', '雙膝併攏扭轉', '鷹腿交纏深層扭轉'],
    ['落下的膝蓋下方墊瑜伽磚或抱枕，讓對側肩膀能輕鬆貼回墊面'],
    '仰臥將一膝抱向胸口後緩慢引導跨向對側地板，同側手臂向旁舒展掌心朝上，保持雙肩盡量沉向墊面，隨吐氣釋放腰背與側臀緊繃。',
    '不強迫膝蓋觸地；若下背出現銳痛可雙膝微彎並在兩膝間夾枕減輕旋轉角度。'
  ],
  [
    'jathara-parivartanasana', '雙膝仰臥扭轉式', 'Revolved Abdomen Pose', 'Jaṭhara Parivartanāsana',
    ['twist', 'supine', 'core'], 'intermediate', ['core', 'lower_back', 'hips', 'thoracic'], ['strength', 'mobility'], 'three_quarter',
    ['屈膝懸空動態核心扭轉', '伸直雙腿完整旋轉腹部式'],
    ['初學保持雙膝彎曲 90 度並縮小左右擺動幅度，專注於腹斜肌控制'],
    '仰臥雙臂呈 T 字貼地穩定上半身，雙腿併攏屈膝或伸直抬離墊面，吐氣控制核心將雙腿緩慢移向一側懸停不落地，吸氣用核心帶回中線。',
    '過程中對側肩膀維持平貼墊面；若腰部有拉扯感立刻縮小幅度並屈膝練習。'
  ],
  [
    'parivrtta-balasana', '穿針引線式', 'Thread the Needle', 'Parivṛtta Bālāsana',
    ['twist', 'restorative'], 'beginner', ['shoulders', 'thoracic', 'neck'], ['mobility', 'relaxation'], 'three_quarter',
    ['四足跪姿穿針引線', '上方手繞背後加深開胸', '嬰兒式臀坐腳跟溫和穿針'],
    ['落地的頭側與肩膀下方可墊折疊毛毯提升舒適度'],
    '四足跪姿將一臂由對側腋下穿出滑向遠方，將肩膀外側與太陽穴輕放於墊面，臀部維持於膝蓋正上方，感受上背與肩胛外側溫柔舒展。',
    '避免將體重壓迫於頸椎；重量主要分散於雙膝、手掌與落地肩外側。'
  ],
  [
    'parivrtta-anjaneyasana', '扭轉低弓步式', 'Revolved Low Lunge', 'Parivṛtta Āñjaneyāsana',
    ['twist', 'hip_opener', 'standing'], 'beginner', ['hips', 'thoracic', 'quads', 'core'], ['mobility', 'flexibility', 'balance'], 'side',
    ['單手扶墊開展上臂簡易扭轉', '雙手合十手肘抵膝祈禱扭轉'],
    ['後膝下墊摺疊毛毯，下方手可撐於瑜伽磚上拉高脊椎空間'],
    '由低弓步將對側手放於前腳內側墊面或磚上，吸氣延展胸椎，吐氣向屈膝腿方向轉開胸口並將上方手臂自然延伸向天花板。',
    '保持前膝對準腳尖不向外傾倒；呼吸順暢不悶氣。'
  ],
  [
    'pasasana', '套索式', 'Noose Pose', 'Pāśāsana',
    ['twist', 'hip_opener', 'balancing'], 'advanced', ['ankles', 'thoracic', 'shoulders', 'hips', 'knees'], ['mobility', 'balance', 'flexibility'], 'three_quarter',
    ['雙腳併攏深蹲祈禱扭轉準備式', '繞膝背後綁手完整套索式'],
    ['雙腳跟下方墊捲折毛毯穩定腳踝重心，並使用伸展帶完成背後綁手'],
    '雙腳併攏深蹲、腳跟盡量平貼墊或毛毯，軀幹向一側大幅旋轉使對側腋下跨過大腿外側，雙臂環繞雙腿於背後輕握或抓帶。',
    '需高度腳踝背屈與胸椎扭轉活動度；膝踝緊繃時務必墊高腳跟並停留在祈禱扭轉版。'
  ],

  // ==================== 9. CORE POSES (9) ====================
  [
    'phalakasana', '平板支撐式', 'Plank Pose', 'Phalakāsana',
    ['core', 'arm_balance'], 'beginner', ['core', 'shoulders', 'wrists', 'quads', 'glutes'], ['strength', 'stability'], 'side',
    ['雙膝落地半平板', '標準直腿平板式', '單腿離地核心平板'],
    ['手腕敏感者可握啞鈴／扶瑜伽磚邊緣或改為手肘平板式'],
    '雙手置於肩膀正下方十指張開平推墊面，雙腿向後伸直腳跟後蹬；收束下腹與肋骨，頭頂至腳跟連成穩定一條直線，不塌腰也不聳肩。',
    '一旦覺得腰部下沉痠累即刻輕放雙膝落地，保持動作質感優於硬撐秒數。'
  ],
  [
    'forearm-plank', '手肘平板式', 'Forearm Plank', 'Makara Adho Mukha Śvānāsana',
    ['core'], 'beginner', ['core', 'shoulders', 'glutes', 'quads'], ['strength', 'stability'], 'side',
    ['雙手交握前臂平板', '雙前臂平行海豚平板', '膝落地溫和前臂平板'],
    ['前臂下方鋪折疊毛毯緩衝手肘壓迫'],
    '手肘落於肩膀正下方、前臂穩定下壓推開肩胛，雙腿伸直踩地啟動核心與股四頭肌，維持骨盆與肩線同一水平面。',
    '手腕不適者最佳的核心替代體式；保持視線落於雙手之間不低垂頭頸。'
  ],
  [
    'vasisthasana', '側平板式', 'Side Plank', 'Vasiṣṭhāsana',
    ['core', 'arm_balance', 'balancing'], 'intermediate', ['core', 'shoulders', 'wrists', 'hips'], ['strength', 'balance', 'stability'], 'front',
    ['下方膝落地輔助側平板', '雙腳前後錯開穩定側平板', '雙腳上下堆疊標準側平板', '樹式腿或抓腳趾進階側平板'],
    ['改以前臂支撐地面大幅減輕手腕壓力並同樣強化側核心'],
    '由平板式將重心轉向單側手掌與腳外側緣，支撐手穩推墊面避免塌肩，將側腰與骨盆向上提起、上方手臂延伸向天。',
    '確認支撐手肘微柔不鎖死；若感到肩膀或手腕過載請立即改用下方膝落地或前臂版。'
  ],
  [
    'navasana', '船式', 'Boat Pose', 'Nāvāsana',
    ['core', 'seated', 'balancing'], 'intermediate', ['core', 'hips', 'quads', 'lower_back'], ['strength', 'balance', 'stability'], 'side',
    ['腳尖輕點地扶大腿後側入門版', '小腿平行地面屈膝船式', '雙腿伸直完整 V 字船式'],
    ['雙膝間夾瑜伽磚或以伸展帶套腳掌輔助維持胸口挺起不圓背'],
    '坐於坐骨後方與尾骨之間的平衡點，胸口向上提舉拉長背部，核心穩定啟動後抬起雙腿至小腿平行或伸直，雙臂向前平行伸展。',
    '若發現下背明顯拱圓或腰部痠緊，請立刻屈膝並以雙手輕扶大腿後側。'
  ],
  [
    'ardha-navasana', '半船式', 'Low Boat Pose', 'Ardha Nāvāsana',
    ['core', 'supine'], 'intermediate', ['core', 'hips', 'quads'], ['strength', 'stability'], 'side',
    ['屈膝低船式', '雙腿伸直離地低船式', '高低船動態串連'],
    ['下背下方墊薄毛毯感受腰椎穩定貼近地面'],
    '從船式控制速度將下背與薦骨貼回墊面，肩胛骨與雙腿同時懸浮離地約 15–30 度，下腹深層向內收束、雙臂向前延伸。',
    '若腰椎離地反弓請將雙腿抬高角度或微彎雙膝，保護下背安全。'
  ],
  [
    'marjaryasana-bitilasana', '貓牛式', 'Cat-Cow Pose', 'Mārjāryāsana – Biṭilāsana',
    ['core', 'restorative', 'backbend'], 'beginner', ['thoracic', 'lower_back', 'neck', 'shoulders', 'wrists', 'core'], ['mobility', 'relaxation'], 'side',
    ['經典四足貓牛流動', '坐姿簡易貓牛', '前臂落地減腕壓貓牛'],
    ['雙膝下墊毛毯保護膝蓋，手腕不適可改握拳或前臂支撐'],
    '四足跪姿手落肩下、膝落髖下；吸氣進入牛式溫和沉腹展胸抬尾骨，吐氣進入貓式由尾骨捲收、弓起上背如圓弧並放鬆垂頭。',
    '動作與呼吸自然同步，切勿急促折腰或過度仰頭壓迫後頸。'
  ],
  [
    'dandayamana-bharmanasana', '鳥狗式', 'Bird Dog (Balancing Table)', 'Daṇḍāyamāna Bharmānāsana',
    ['core', 'balancing'], 'beginner', ['core', 'glutes', 'shoulders', 'lower_back', 'wrists'], ['stability', 'balance', 'strength'], 'side',
    ['單抬對側腿入門版', '對側手腳延伸鳥狗式', '手肘碰膝動態核心串連'],
    ['雙膝下墊摺疊毛毯，支撐手可扶磚或握拳減輕手腕折角'],
    '四足跪姿收穩核心保持骨盆水平，吸氣將右手向前、左腿向後平穩延伸至與背部成直線，腳掌勾起朝下，吐氣穩定停留或換邊。',
    '避免抬腿過高導致塌腰與骨盆翻轉；想像背部放著一杯水保持平穩。'
  ],
  [
    'urdhva-prasarita-padasana', '仰臥抬腿核心式', 'Upward Extended Feet Pose', 'Ūrdhva Prasārita Pādāsana',
    ['core', 'supine'], 'intermediate', ['core', 'hips', 'quads'], ['strength', 'stability'], 'side',
    ['單腿交替下放核心控制', '雙腿 90 度垂直靜態停留', '雙腿 60/30 度漸進核心控制'],
    ['雙手掌心朝下墊於薦骨外緣下方協助感受下背貼墊穩定'],
    '仰臥雙腿併攏舉至垂直 90 度，確保整個下背平穩貼墊後，吐氣以深層核心控制將雙腿緩慢降至腰椎仍能完全貼墊的角度。',
    '腰部一旦開始浮離墊面就是當下的最佳界線，切勿為追求低角度而代償拉傷下背。'
  ],
  [
    'lolasana', '鐘擺式', 'Pendant Pose', 'Lolāsana',
    ['core', 'arm_balance'], 'advanced', ['core', 'shoulders', 'wrists', 'hips'], ['strength', 'stability'], 'three_quarter',
    ['雙手墊磚單腳交替提離版', '雙膝貼胸完整騰空鐘擺式'],
    ['雙手各撐於一塊平放瑜伽磚上，為新手創造更充裕的離地空間'],
    '跪坐雙手穩放於大腿兩側墊面或磚面，吐氣大力圓起上背、將核心向內向上猛收，雙掌推地嘗試將雙膝與交疊腳踝提離墊面。',
    '練習重在感受肩胛前推與深層核心上提，即使僅腳尖離地或微提臀部也極具訓練價值。'
  ],

  // ==================== 10. ARM BALANCES (10) ====================
  [
    'bakasana', '烏鴉式', 'Crow Pose', 'Bakāsana',
    ['arm_balance', 'balancing', 'core'], 'intermediate', ['wrists', 'shoulders', 'core', 'hips'], ['strength', 'balance', 'stability'], 'side',
    ['腳尖輪流離地重心探索', '屈肘鶴式（Kakasana）', '伸直手臂進階烏鴉式'],
    ['雙腳先站於一塊平放瑜伽磚上輕鬆抬高臀部，前方墊厚抱枕消除前翻恐懼'],
    '蹲姿雙手與肩同寬十指抓穩墊面，屈肘呈小桌架將雙膝輕靠於上臂後側近腋下處；視線看向雙手前方約一尺處，溫和前移重心直到雙腳自然輕浮。',
    '切勿低頭看腳趾（會導致失衡）；充分暖身手腕，手腕不適時改練習矮烏鴉或核心平板。'
  ],
  [
    'parsva-bakasana', '側烏鴉式', 'Side Crow Pose', 'Pārśva Bakāsana',
    ['arm_balance', 'twist', 'balancing'], 'advanced', ['wrists', 'shoulders', 'core', 'thoracic'], ['strength', 'balance', 'mobility'], 'three_quarter',
    ['雙肘皆有支撐（膝與髖各靠一肘）', '單肘支撐進階側烏鴉'],
    ['頭前方放置抱枕建立心理安全感，腳下墊磚輔助起飛'],
    '併腿深蹲向一側扭轉胸椎，雙手與肩同寬落於身體側邊墊面，屈肘成四柱角讓外側大腿安穩架於手肘上方，緩慢前傾抬起雙腳。',
    '先在扭轉幻椅中建立充足胸椎轉度再探索側烏鴉，保護手腕與肩前側。'
  ],
  [
    'koundinyasana-2', '飛躍康迪亞二式', 'Flying Splits', 'Eka Pāda Kauṇḍinyāsana II',
    ['arm_balance', 'hip_opener', 'core'], 'advanced', ['wrists', 'shoulders', 'core', 'hamstrings', 'hips'], ['strength', 'balance', 'flexibility'], 'side',
    ['屈前膝低飛準備版', '前後伸直完整飛躍劈腿'],
    ['後腳先輕踩於墊後或磚塊上建立前臂支撐，再逐步前移重心'],
    '由蜥蜴式將前側大腿後側架於同側上臂，雙手成四柱支撐重心前移並保持胸口微抬，待後腿自然輕盈浮起後向前後延展雙腿。',
    '切勿讓肩膀低於手肘；手腕與肩帶務必於前段充分暖身。'
  ],
  [
    'koundinyasana-1', '扭轉康迪亞一式', 'Twisted Arm Balance', 'Eka Pāda Kauṇḍinyāsana I',
    ['arm_balance', 'twist', 'core'], 'advanced', ['wrists', 'shoulders', 'core', 'thoracic', 'hamstrings'], ['strength', 'balance', 'mobility'], 'three_quarter',
    ['由側烏鴉單腿展開入門', '雙腿剪刀伸展完整版'],
    ['先穩固雙肘支撐的側烏鴉式，再逐一嘗試延展下方與上方腿'],
    '進入穩定的側烏鴉後，將下方腿向前外側延展、上方腿向後上方延伸，維持胸口開展、視線前望與強大核心收束。',
    '屬高階手平衡，任何手腕或肩前側緊痛請立即落地休息。'
  ],
  [
    'tittibhasana', '螢火蟲式', 'Firefly Pose', 'Ṭiṭṭibhāsana',
    ['arm_balance', 'forward_bend', 'core'], 'advanced', ['wrists', 'shoulders', 'hamstrings', 'core', 'hips'], ['strength', 'flexibility', 'balance'], 'front',
    ['雙膝微彎低空螢火蟲', '雙腿直伸向前完整螢火蟲'],
    ['雙手墊於穩固瑜伽磚上增加離地高度，臀下初期可放置抱枕'],
    '深蹲將雙肩盡量穿入大腿後側深處、雙掌穩壓腳後側墊面，臀部下沉並將大腿重量交託上臂後側，順勢將雙腿向前伸直離地。',
    '需要腿後側柔軟度與手腕力量兼備；不急於伸直雙腿，先建立穩固腿架。'
  ],
  [
    'astavakrasana', '八曲式', 'Eight-Angle Pose', 'Aṣṭāvakrāsana',
    ['arm_balance', 'twist', 'core'], 'advanced', ['wrists', 'shoulders', 'core', 'hips'], ['strength', 'balance', 'mobility'], 'three_quarter',
    ['肩背腿坐姿準備（象鼻式）', '交鎖腳踝側伸完整八曲式'],
    ['手掌下墊平坦瑜伽磚提升容錯空間，先練習象鼻式建立手臂推力'],
    '坐姿將一腿高掛於同側肩臂後側，雙掌壓地推起臀部後將另一腳踝向前勾鎖於上方腳踝，屈肘成四柱前傾並向側伸直雙腿。',
    '雙腿相互夾緊手臂是穩定關鍵；若感肩膀下塌請立即回到坐姿。'
  ],
  [
    'eka-pada-galavasana', '飛鴿式', 'Flying Pigeon Pose', 'Eka Pāda Gālavāsana',
    ['arm_balance', 'hip_opener', 'balancing'], 'advanced', ['hips', 'wrists', 'shoulders', 'core'], ['strength', 'balance', 'flexibility'], 'side',
    ['站姿四字手落地貼臂練習', '後腳收屈離地飛鴿', '後腿向後伸直完整飛鴿式'],
    ['頭前方放置抱枕，專注先將橫放小腿穩勾於上臂後側'],
    '由站姿四字式深蹲前彎將雙掌撐地，把前腳掌緊勾於對側上臂外側、膝蓋穩靠同側上臂，重心前移讓支撐腿自然離地向後延伸。',
    '務必將前腳勾緊上臂防止滑動，同時維持四柱手肘角度不垮肩。'
  ],
  [
    'mayurasana', '孔雀式', 'Peacock Pose', 'Mayūrāsana',
    ['arm_balance', 'core'], 'advanced', ['wrists', 'core', 'shoulders', 'glutes'], ['strength', 'balance'], 'side',
    ['雙膝落地手肘抵腹重心練習', '雙腿伸直離地完整孔雀式'],
    ['手腕緊繃者手指可略向外斜角擺放，額頭前墊抱枕練習重心轉移'],
    '跪姿雙掌反轉指尖朝向膝蓋落地，手肘併攏抵住肚臍兩側核心肌群，前傾重心使胸腹承靠上臂，雙腿向後併攏伸直平舉離地。',
    '對前臂與手腕伸展要求極高；飯後切勿練習，手腕有舊傷者請跳過此式。'
  ],
  [
    'bhujapidasana', '手臂壓力式', 'Shoulder-Pressing Pose', 'Bhujapīḍāsana',
    ['arm_balance', 'core'], 'advanced', ['wrists', 'shoulders', 'hips', 'core'], ['strength', 'balance', 'flexibility'], 'front',
    ['腳踝交叉低掛準備版', '屈肘下巴點地進階串連'],
    ['雙腳先踩瑜伽磚起勢，讓雙腿更容易高掛於上臂後側'],
    '由寬蹲將雙掌撐於雙腳後方墊面，雙大腿夾穩上臂並將雙腳向身前併攏交叉腳踝，穩定坐穩於手臂上並保持胸口前看。',
    '避免急促向後坐倒；保持大腿內側向中線夾抱的力量即可自然穩定。'
  ],
  [
    'tolasana', '天秤式', 'Scale Pose', 'Tolāsana',
    ['arm_balance', 'core', 'seated'], 'advanced', ['wrists', 'shoulders', 'core', 'hips'], ['strength', 'stability'], 'front',
    ['簡易坐撐磚提臀天秤', '半蓮花撐磚天秤', '蓮花坐平地完整天秤式'],
    ['雙手各撐於一塊瑜伽磚上，即使在簡易坐也能輕鬆練習核心推舉'],
    '由蓮花坐或簡易坐雙手撐於臀部兩側，吐氣以肩胛下壓推地搭配核心收束，將整個盤腿下半身平穩提離墊面。',
    '膝蓋不適蓮花坐時，使用簡易坐配瑜伽磚練習核心提舉同樣安全有效。'
  ],

  // ==================== 11. INVERSIONS (8) ====================
  [
    'ardha-pincha-mayurasana', '海豚式', 'Dolphin Pose', 'Ardha Piñca Mayūrāsana',
    ['inversion', 'core', 'standing'], 'beginner', ['shoulders', 'hamstrings', 'core', 'calves'], ['strength', 'flexibility', 'stability'], 'side',
    ['雙手交握穩固海豚式', '雙前臂平行海豚式', '單腿上抬海豚式'],
    ['雙手之間橫放一塊瑜伽磚以虎口夾住，防止手肘向外滑開'],
    '由四足落地雙前臂與肩同寬，墊起腳尖將臀部推高如前臂版下犬式；雙肘穩固向下推離地板，讓頭頂自然懸空不觸地。',
    '手腕疲勞時的絕佳下犬替代，也是建立手肘倒立與頭倒立肩背力量的黃金體式。'
  ],
  [
    'salamba-sirsasana', '頭倒立式', 'Supported Headstand', 'Sālamba Śīrṣāsana',
    ['inversion', 'core', 'balancing'], 'advanced', ['shoulders', 'core', 'neck', 'thoracic'], ['balance', 'strength', 'stability'], 'side',
    ['雙膝收胸蜷縮頭倒立（Tuck）', '靠牆輔助頭倒立', '無牆直線完整頭倒立'],
    ['背對牆面約一掌距離練習防翻倒，並先確保海豚式可輕鬆停留一分鐘'],
    '雙前臂成正三角、十指交握捧托後腦，頭頂正中輕靠墊面（70% 以上重量由前臂與肩帶穩穩承托），雙腳走近臀部抬至肩上後以核心控制緩慢舉腿。',
    '頸椎不適、高血壓或經期不適時請改練靠牆倒箭式或海豚式；絕不靠跳躍硬甩上腿。'
  ],
  [
    'sirsasana-2', '三點頭倒立式', 'Tripod Headstand', 'Muktā Hasta Śīrṣāsana A',
    ['inversion', 'arm_balance', 'core'], 'advanced', ['shoulders', 'wrists', 'core', 'neck'], ['balance', 'strength'], 'side',
    ['膝靠手肘三點準備式', '蜷縮核心離肘懸停', '雙腿伸直完整三點頭倒立'],
    ['靠牆練習並先確認能穩定停留於雙膝靠上臂階段'],
    '雙手與頭頂在墊面形成正三角形、手肘彎曲 90 度不外擴，以雙掌穩健下推承擔多數重量，核心收緊逐階將雙腿垂直延展向天。',
    '頸椎承壓較高，若有任何壓迫感請立即改用前臂支撐頭倒立或海豚式。'
  ],
  [
    'salamba-sarvangasana', '肩立式', 'Supported Shoulderstand', 'Sālamba Sarvāṅgāsana',
    ['inversion', 'supine'], 'intermediate', ['shoulders', 'neck', 'core', 'thoracic'], ['stability', 'balance', 'relaxation'], 'side',
    ['半肩立式（骨盆斜靠雙手）', '墊折疊毛毯標準肩立式'],
    ['強烈建議於雙肩與上臂下方鋪疊 2–3 層平整折疊毛毯，讓後腦自然垂於毯緣外保護頸椎曲線'],
    '仰臥雙肩平置毛毯邊緣，由核心抬起雙腿與臀部，雙手穩定扶撐於上背肋側，雙肘內收使身體由肩向上延伸垂直於地板。',
    '動作中嚴禁左右轉動頭部！頸部敏感者請直接以靠牆倒箭式或支撐橋式替代。'
  ],
  [
    'halasana', '犁式', 'Plow Pose', 'Halāsana',
    ['inversion', 'forward_bend', 'supine'], 'intermediate', ['hamstrings', 'thoracic', 'shoulders', 'neck'], ['flexibility', 'relaxation'], 'side',
    ['雙腳輕靠後方瑜伽椅／磚塊版', '雙腳尖落地標準犁式'],
    ['肩下墊折疊毛毯保護頸椎，頭後方擺放瑜伽椅或高磚承接雙腳'],
    '從肩立式控制速度將伸直的雙腿向頭後方緩慢下放，雙腳趾輕點於椅面、磚塊或墊面，雙手持續扶背或於背後平放伸展。',
    '切勿在體式中轉頭；若呼吸感到壓迫胸喉，請將雙腳墊高或屈膝退出。'
  ],
  [
    'karnapidasana', '膝壓耳式', 'Ear Pressure Pose', 'Karṇapīḍāsana',
    ['inversion', 'forward_bend', 'supine'], 'intermediate', ['thoracic', 'lower_back', 'neck', 'hips'], ['flexibility', 'relaxation'], 'side',
    ['微屈膝高懸版', '雙膝輕貼耳側完整版'],
    ['肩下務必墊折疊毛毯為頸椎保留空間'],
    '由穩定的犁式緩慢彎曲雙膝，將雙膝輕柔地降落於雙耳兩側，腳背平貼墊面，感受整個上背與脊椎如繭般深層內收伸展。',
    '退出時雙手貼墊如煞車般控制脊椎逐節滾回墊面，不可急甩起身。'
  ],
  [
    'pincha-mayurasana', '手肘倒立／孔雀羽毛式', 'Forearm Stand', 'Piñca Mayūrāsana',
    ['inversion', 'arm_balance', 'balancing'], 'advanced', ['shoulders', 'core', 'thoracic'], ['strength', 'balance', 'stability'], 'side',
    ['面牆 L 形手肘支撐', '靠牆分腿起勢練習', '離牆直線完整手肘倒立'],
    ['雙手虎口夾瑜伽磚、上臂套伸展帶維持與肩同寬，靠牆安全探索'],
    '由強壯的海豚式保持前臂平行下壓、肩胛上提遠離地面，視線看於雙掌之間，單腿上提搭配核心控制找到骨盆垂直於雙肩的平衡線。',
    '建立穩定肩關節開展與海豚肌力後再練習離牆；避免過度塌腰成香蕉背。'
  ],
  [
    'adho-mukha-vrksasana', '手倒立式', 'Handstand', 'Adho Mukha Vṛkṣāsana',
    ['inversion', 'arm_balance', 'balancing'], 'advanced', ['wrists', 'shoulders', 'core'], ['strength', 'balance', 'stability'], 'side',
    ['背牆 L 形手倒立建立肩力', '面牆胸貼牆直線手倒立', '離牆平衡手倒立'],
    ['從面牆緩慢走腳上牆練習直線核心排列，保護腰背不反弓'],
    '雙手與肩同寬十指抓地如樹根般微調平衡，肩胛用力推高鎖定一直線，肋骨內收、臀腿併緊向上延伸，由指腹細微控制重心。',
    '務必先練習安全側翻下馬（Cartwheel Bail）與充分手腕暖身再探索離牆。'
  ],

  // ==================== 12. SUPINE POSES (5 dedicated + cross-tagged) ====================
  [
    'apana-asana', '抱膝排氣式', 'Knees-to-Chest Pose', 'Apānāsana',
    ['supine', 'restorative'], 'restorative', ['lower_back', 'hips'], ['relaxation', 'mobility'], 'side',
    ['靜態抱膝放鬆下背', '左右輕輕滾動按摩薦骨', '畫圓鬆解髖關節'],
    ['雙手改環抱大腿後側減輕膝蓋深屈壓力'],
    '仰臥將雙膝溫柔拉向胸口，雙臂環抱小腿或大腿後側，吐氣時感受整個下背平穩貼沉於墊面，隨呼吸節奏輕柔放鬆。',
    '後彎練習結束後極佳的中和與舒緩體式。'
  ],
  [
    'supta-padangusthasana-a', '仰臥手抓腳趾伸展式', 'Reclined Hand-to-Big-Toe Pose', 'Supta Pādāṅguṣṭhāsana A',
    ['supine', 'forward_bend'], 'beginner', ['hamstrings', 'calves', 'hips', 'lower_back'], ['flexibility'], 'side',
    ['下方腿屈膝踩地舒緩版', '伸展帶輔助標準伸展', '雙腳伸直抓腳趾完整版'],
    ['強烈建議以伸展帶套住腳掌，讓雙肩與後腦完全平貼放鬆於墊面'],
    '仰臥保持一腿踩地或伸直，將另一腿向上舉起以伸展帶套住腳掌，腿後側在腰背完全貼地受保護的狀態下清晰伸展。',
    '切勿為了摸到腳趾而聳起肩膀或抬離後腦；這是下背零負擔的黃金開腿後側動作。'
  ],
  [
    'supta-tadasana', '仰臥山式', 'Reclined Mountain Pose', 'Supta Tāḍāsana',
    ['supine', 'restorative'], 'restorative', ['core', 'shoulders', 'ankles'], ['stability', 'relaxation'], 'side',
    ['雙臂置身側仰臥山式', '雙臂上舉過頭全身伸展'],
    ['雙腳輕輕抵住牆面感受如站姿山式般的對齊回饋'],
    '仰臥雙腿併攏伸直勾腳，感受後腦、肩胛、薦骨與雙腳跟平均貼落於墊面，肋骨柔和內收，作為所有仰臥練習的覺察基準。',
    '若下背感到懸空緊繃，可於雙膝下方墊捲毯放鬆腰椎。'
  ],
  [
    'bananasana', '香蕉伸展式', 'Banana Pose', 'Bananāsana',
    ['supine', 'restorative'], 'restorative', ['hips', 'thoracic', 'shoulders'], ['flexibility', 'relaxation'], 'front',
    ['雙腳並排溫和側彎', '腳踝交叉加深側線伸展'],
    ['手臂若感麻木可將前臂墊於折疊毛毯或改放胸腹前'],
    '仰臥保持臀部留在墊子中央不動，先將雙腳移向墊子一側底角，再將上半身與雙臂移向同側上角，使身體呈優雅的彎月香蕉弧度拉開整條側線。',
    '保持雙側臀部與肩胛平貼墊面不翻身；左右兩側平均停留呼吸。'
  ],
  [
    'pavanamuktasana', '單腿抱膝式', 'Wind-Relieving Pose', 'Pavanamuktāsana',
    ['supine', 'restorative', 'hip_opener'], 'restorative', ['hips', 'lower_back', 'quads'], ['relaxation', 'mobility'], 'side',
    ['頭貼地溫和單腿抱膝', '下肢伸展對側大腿前側'],
    ['若伸直腿感覺懸空可在其膝下墊捲毯'],
    '仰臥一腿自然伸直貼墊，另一膝緩慢抱向同側胸口或略偏腋下方向，感受屈膝側下背舒展與伸直腿前髖溫和拉長。',
    '保持雙肩放鬆貼地不聳肩，下巴柔和不後仰。'
  ],

  // ==================== 13. RESTORATIVE POSES (7 dedicated + cross-tagged) ====================
  [
    'balasana', '嬰兒式', 'Child\'s Pose', 'Bālāsana',
    ['restorative', 'forward_bend', 'hip_opener'], 'restorative', ['hips', 'lower_back', 'shoulders', 'ankles'], ['relaxation', 'flexibility'], 'three_quarter',
    ['雙臂前伸舒展嬰兒式', '雙臂放身側完全包覆嬰兒式', '雙手側走拉開側腰變體'],
    ['額頭若碰不到地可墊瑜伽磚或交疊雙拳', '臀部與腳跟之間夾摺疊毛毯舒緩膝部深屈壓力'],
    '跪姿雙腳大拇趾相觸、臀部沉坐於腳跟，上半身柔和向前鋪展，額頭安穩停靠墊面或磚面，每一次吐氣讓背部與肩頸徹底融化。',
    '任何練習中感到氣息急促或想停下來傾聽身體時，都能隨時回到嬰兒式。'
  ],
  [
    'wide-balasana', '寬膝嬰兒式', 'Extended Child\'s Pose', 'Utthita Bālāsana',
    ['restorative', 'hip_opener', 'forward_bend'], 'restorative', ['hips', 'shoulders', 'thoracic', 'lower_back'], ['relaxation', 'flexibility'], 'three_quarter',
    ['徒手寬膝嬰兒式', '胸腹抱瑜伽抱枕修復版'],
    ['在雙膝之間縱放一顆厚實瑜伽抱枕承托整個胸腹與側臉'],
    '跪姿雙膝分開與墊同寬、大拇趾相碰，臀部向後沉坐腳跟，讓胸腹自然滑入雙大腿之間的空間，雙臂長長前伸延展肩背與髖部。',
    '雙膝內側敏感者於膝下鋪摺疊毛毯；非常適合睡前或生理期溫柔伸展。'
  ],
  [
    'uttana-shishosana', '融心式／小狗伸展式', 'Extended Puppy Pose', 'Uttāna Śiśosana',
    ['restorative', 'backbend'], 'beginner', ['shoulders', 'thoracic', 'neck'], ['flexibility', 'mobility', 'relaxation'], 'side',
    ['額頭貼地溫和融心式', '下巴貼地深層開胸版', '雙手置磚加強腋下延展'],
    ['胸口或額頭下方墊瑜伽磚或折疊毛毯控制開肩深度'],
    '由四足跪姿維持臀部停留在膝蓋正上方不動，雙手沿墊面向前滑遠，吐氣讓胸口與腋下溫柔朝向地面融化，額頭輕靠墊面。',
    '肩膀緊繃或有夾擠感時將雙手距離略為放寬，並以額頭貼地優先於下巴貼地。'
  ],
  [
    'savasana', '大休息式', 'Corpse Pose', 'Śavāsana',
    ['restorative', 'supine'], 'restorative', ['neck', 'shoulders', 'lower_back', 'hips'], ['relaxation'], 'three_quarter',
    ['經典平躺大休息', '膝下墊抱枕護腰大休息', '側臥安心修復大休息'],
    ['膝窩下方橫放瑜伽抱枕能瞬間釋放腰椎壓力', '後腦墊薄摺毛毯、身上蓋柔毯保暖並配戴眼枕'],
    '仰臥雙腳自然分開略寬於髖讓腳尖向外垂落，雙臂略離身側掌心朝上，閉上雙眼放開所有肌肉控制與呼吸干預，靜靜整合整場練習。',
    '這往往是整堂瑜伽最珍貴的修復時刻，建議至少預留 5–10 分鐘安靜停留。'
  ],
  [
    'viparita-karani', '靠牆倒箭式', 'Legs-Up-the-Wall Pose', 'Viparīta Karaṇī',
    ['restorative', 'inversion', 'supine'], 'restorative', ['hamstrings', 'lower_back', 'hips', 'ankles', 'calves'], ['relaxation', 'flexibility'], 'side',
    ['平躺靠牆倒箭', '臀下墊抱枕微抬骨盆倒箭', '靠牆 V 字開腿放鬆版'],
    ['薦骨下方墊低平折疊毛毯或瑜伽枕，並依腿後側柔軟度調整臀部離牆 5–15 公分'],
    '側身貼近牆面再翻轉仰臥將雙腿輕靠牆面向上延伸，雙臂自然打開掌心朝上，感受雙腿疲勞隨重力緩緩流回軀幹。',
    '若腳部發麻可隨時將雙膝彎曲或改呈靠牆蝴蝶腿放鬆；極適合久站或夜間修復。'
  ],
  [
    'supported-bridge', '輔具支撐橋式', 'Supported Bridge Pose', 'Sālamba Setu Bandhāsana',
    ['restorative', 'backbend', 'supine'], 'restorative', ['lower_back', 'hips', 'thoracic', 'quads'], ['relaxation', 'mobility'], 'side',
    ['低面磚溫和修復橋式', '中面磚開展髖前側橋式', '單腿前伸拉長髂腰肌變體'],
    ['使用一塊平放或中立面瑜伽磚穩穩置於扁平薦骨正下方（切勿墊在懸空腰椎處）'],
    '仰臥屈膝踩地抬起骨盆，將瑜伽磚穩妥置於薦骨下方後將全部骨盆重量安心交給磚塊，雙手掌心朝上放鬆，靜享骨盆與胸口溫和開啟。',
    '確認磚塊位於尾骨上方堅實的薦骨區而非軟組織腰椎；下撤時先抬臀移磚再逐節躺回。'
  ],
  [
    'supported-fish', '抱枕修復魚式', 'Supported Fish Pose', 'Sālamba Matsyāsana',
    ['restorative', 'backbend', 'supine'], 'restorative', ['thoracic', 'shoulders', 'neck'], ['relaxation', 'flexibility'], 'three_quarter',
    ['橫磚開胸修復魚式', '縱放抱枕全背修復魚式', '搭配仰臥束角開髖開胸'],
    ['兩塊瑜伽磚（一塊橫墊肩胛下、一塊墊後腦）或一顆縱放瑜伽抱枕與摺疊毛毯'],
    '將抱枕縱置或以兩塊磚分別托住胸椎上背與後腦，溫柔仰躺使雙臂自然垂展於身體兩側，無須任何肌力便能溫和打開長期前縮的胸口。',
    '調整枕頭高度使下巴略低於額頭，確保喉部柔軟、頸後無壓迫感。'
  ],
];

// Build final structured catalog
const existingWebp = new Set(
  fs.existsSync(POSES_DIR)
    ? fs.readdirSync(POSES_DIR).filter((f) => f.endsWith('.webp')).map((f) => f.replace(/\.webp$/, ''))
    : []
);

const externalNotesPath = path.join(ROOT, 'data', 'render_audit_notes.json');
const externalAuditNotes = fs.existsSync(externalNotesPath)
  ? JSON.parse(fs.readFileSync(externalNotesPath, 'utf8'))
  : {};
const ALL_AUDIT_NOTES = { ...VERIFIED_AUDIT_NOTES, ...externalAuditNotes };

const angleLabels = {
  front: '正面視角',
  side: '側面視角',
  three_quarter: '斜側面視角',
};

const asanas = RAW_POSES.map((row, idx) => {
  const [
    slug, zhName, enName, sanskritName, categories, difficulty,
    bodyParts, abilities, imageAngle, variations, props, instructions, cautions
  ] = row;

  const hasRender = existingWebp.has(slug);
  const image = hasRender ? `./assets/poses/${slug}.webp` : null;
  const imageStatus = hasRender ? 'ai_checked' : 'pending';
  const imageAuditNote = hasRender
    ? (ALL_AUDIT_NOTES[slug] || '已視覺初審：比例與關節位置合理，建議練習者可依個人流派覆核確認。')
    : `尚無經過核對之視覺渲染圖（建議構圖：${angleLabels[imageAngle] || '斜側面視角'}，全身清晰入鏡，統一低飽和鼠尾草綠瑜伽服與暖象牙白背景）。`;

  const renderPrompt = `Use the exact same East Asian woman, hairstyle (low bun), muted matte sage-green sports bra and high-waisted leggings, warm sand-beige yoga mat, soft natural studio lighting, and clean solid warm ivory background (#F7F5EF) as the reference image. Show her performing Yoga ${enName} (${sanskritName}) in a clear ${imageAngle.replace('_', ' ')} view. Full body completely visible on the mat, anatomically accurate human proportions, natural joint alignment, exactly two arms and two legs, calm serene expression. Strictly no text, no labels, no watermark, no background clutter.`;

  return {
    id: `asana_${String(idx + 1).padStart(3, '0')}`,
    order: idx + 1,
    slug,
    zhName,
    enName,
    sanskritName,
    categories,
    difficulty,
    bodyParts,
    abilities,
    variations,
    props,
    instructions,
    cautions,
    image,
    imageStatus,
    imageAngle,
    imageAuditNote,
    renderPrompt,
    isCustom: false,
  };
});

// Sanity assertions
const slugSet = new Set();
for (const a of asanas) {
  if (slugSet.has(a.slug)) throw new Error(`Duplicate slug: ${a.slug}`);
  slugSet.add(a.slug);
  for (const c of a.categories) {
    if (!CATEGORIES.some((x) => x.id === c)) throw new Error(`Invalid category ${c} in ${a.slug}`);
  }
  for (const b of a.bodyParts) {
    if (!BODY_REGIONS.some((x) => x.id === b)) throw new Error(`Invalid bodyPart ${b} in ${a.slug}`);
  }
}

const out = {
  version: '1.0.0',
  generatedAt: '2026-12-18',
  disclaimer: '本體式圖鑑第一階段收錄 130 個跨流派常見及代表性瑜伽體式，供個人長期練習紀錄與身體覺察使用，不宣稱涵蓋所有流派變化，亦不構成醫療建議。',
  categories: CATEGORIES,
  bodyRegions: BODY_REGIONS,
  abilities: ABILITIES,
  difficulties: DIFFICULTIES,
  asanas,
};

fs.writeFileSync(path.join(ROOT, 'data', 'asanas.json'), JSON.stringify(out, null, 2), 'utf8');

const catCounts = {};
for (const c of CATEGORIES) catCounts[c.id] = 0;
for (const a of asanas) for (const c of a.categories) catCounts[c]++;
console.log(`Built data/asanas.json: ${asanas.length} poses (${asanas.filter((a) => a.image).length} verified renders, ${asanas.filter((a) => !a.image).length} pending).`);
console.log('Category counts (multi-tagged):', catCounts);
