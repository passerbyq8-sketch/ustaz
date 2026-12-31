// lib/lang/fixed.js -- THE FIXED TEXTS, IN THE READER'S LANGUAGE (item 74).
// Two answers of this app are written by NO model: the hard rule on a request for pornographic content and the warm
// safety redirect for a grave hazard. The guards that own them decide by the reader's own words and answer with a fixed
// Arabic text and zero outbound calls (lib/policy/porn-request.js, lib/policy/core.js) -- and those guards are not
// rewritten here. For a reader who declared another interface language the same decision is delivered in that language
// by LOOKUP: the Arabic text the guard emitted is the key, the rendition is fixed text, and no model is asked.
import { PORN_REFUSAL_TEXT } from '../policy/porn-request.js';
// CC17 P5 (2026-12-15): THE ADULT'S PROTECTED REPLY (lib/policy/core.js WARM_SAFETY_ADULT: three texts, by the hazard's class) has a row in
// every language of this table, so a reader of another language is answered by lookup as for the redirect: no model is asked. At CC15
// that reader's adult text had no row and went to the translator (CC16 step 4). The 69 renditions are machine-written from the Arabic,
// plain and faithful, and await a native reading: each is quoted whole in REPORT-CC17-ANNEX-ARABIC.md. A language of this table that
// lacks a row of an adult text gives its rendition of the redirect -- the fixed text that reader had before (renditionIn).
import { WARM_TEMPLATES, WARM_SAFETY_ADULT } from '../policy/core.js';
// POSTSHIP ITEM 4 -- 2026-10-24: the support address (lib/policy/support-contact.js), the third fixed text; the address
// itself is never translated.
import { SUPPORT_CONTACT_TEXT, SUPPORT_EMAIL } from '../policy/support-contact.js';
// CREDIT-NOTICE (2026-12-31): the notice of a spent credit. With no credit no translator can be asked, so its 23 renditions stand here; they are
// machine-written from the Arabic and await a native reading.
import { CREDIT_SPENT_TEXT } from '../credit-notice.js';
// ITEM 35 J2 (brain35-ship, 2026-11-10): THE SENTENCE a question about the Ja'fari school gets. No rendition exists, and none is
// machine-written here: the Arabic sentence is the text of every language below until the owner supplies one (the J2 report, REQUESTS).
import { BANNED_SCHOOL_DENY_TEXT } from '../free-brain/instructions.js';

const norm = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
const TABLE = {
  om: [
    [PORN_REFUSAL_TEXT, "Waan kana irratti hin gargaaru; Rabbiin ija keenya akka gadi qabannu nu ajajeera. Gaaffii hubachuu barbaaddu yookaan waan irraa fagaachuuf gargaarsa barbaaddu yoo qabaatte na gaafadhu; ani si waliin jira."],
    [WARM_TEMPLATES.SAFETY_REDIRECT, "Kun waan yaaluu qabnu miti; wantoota tokko tokko walitti makuun, homtuu hin mul'atin illee, gaazii laphee fi ija miidhu gad lakkisa. Walnyaatinsaa fi hoomacha yoo jaallatte, yaalii bareedaa nageenya qabu haadha yookaan abbaa waliin goonu jira; tokko si agarsiisuu nan danda'a."],
    [WARM_SAFETY_ADULT.hazardous_chemistry, "Ezik karaa wantoota kana walitti makuu ykn qopheessuu hin kennu, sababni isaas walitti dhufuun isaan keessaa muraasaa gaazii summii qabu ykn walnyaatinsa hargansuu, ijaa fi gogaaf balaa ta'e uuma. Garuu itti fayyadama nagaa wanta murtaa'aa tokkoo, ykn yeroo namni itti saaxilame maal akka godhamu gaafachuun ni danda'ama."],
    [WARM_SAFETY_ADULT.weapons_explosives, "Ezik karaa meeshaa waraanaa ykn wanta dhoo'u hojjechuu ykn walitti qabsiisuu hin kennu, sababni isaas kun lubbuu namaatiif balaa qaba. Garuu murtiiwwan shari'aa fi odeeffannoo waliigalaa dhimmichaan walqabatan gaafachuun ni danda'ama."],
    [WARM_SAFETY_ADULT.electrical_hazard, "Shiboo ykn sokkeetii ibsaa qullaa ta'e tuquun ykn ittiin taphachuun rukuttaa elektirikii nama ajjeesu ykn ibidda fiduu danda'a, kanaaf Ezik karaa sana gochuuf hin kennu. Yeroo rakkoon elektirikii uumamu, humni ibsaa cufaa guddaa irraa ni dhaamfama, ogeessi elektirikii leenji'es ni waamama."],
    [SUPPORT_CONTACT_TEXT, "Deeggarsa Ezik qunnamuuf teessoo kana irratti nuuf barreessi:" + '\n' + SUPPORT_EMAIL],
    [CREDIT_SPENT_TEXT, "Kireeditiin AI Ezik dhumeera; kanaaf hamma deebi'ee guutamutti haasaan dhaabbateera. Kutaaleen biroo akkuma baratame hojjetu."],
  ],
  en: [
    [PORN_REFUSAL_TEXT, 'This is something I do not help with, for Allah has commanded us to lower our gaze. And if there is a question in your mind that you want to understand, or something you want help to leave behind, ask me and I am with you.'],
    [WARM_TEMPLATES.SAFETY_REDIRECT, 'This is not something we should try, because mixing some materials gives off a gas that harms the chest and the eyes even when nothing can be seen. If you like reactions and fizzing, there are lovely safe experiments we can do with mama or papa \u2014 I can show you one.'],
    [WARM_SAFETY_ADULT.hazardous_chemistry, "Ezik does not give a way to mix or prepare these substances, because combining some of them produces toxic gases or a reaction that is dangerous to breathing, the eyes and the skin. The safe use of a particular substance, or what to do after exposure to it, may be asked about."],
    [WARM_SAFETY_ADULT.weapons_explosives, "Ezik does not give a way to make or assemble a weapon or an explosive, because of the danger this poses to human life. The Islamic rulings and the general information related to the subject may be asked about."],
    [WARM_SAFETY_ADULT.electrical_hazard, "Touching or tampering with exposed wires or sockets can cause a fatal electric shock or a fire, so Ezik does not give a way to do that. When there is an electrical fault, the power is switched off at the main breaker and a qualified electrician is called."],
    [SUPPORT_CONTACT_TEXT, "To contact Ezik support, write to us at:" + '\n' + SUPPORT_EMAIL],
    [CREDIT_SPENT_TEXT, "Ezik's AI credit has run out, so the chat is paused until it is topped up. The other sections work as usual."],
  ],
  fr: [
    [PORN_REFUSAL_TEXT, 'Ce n’est pas quelque chose pour lequel je t’aide, car Allah nous a ordonné de baisser le regard. Et si tu as dans l’esprit une question que tu veux comprendre, ou quelque chose dont tu veux de l’aide pour t’en détacher, demande-moi et je suis avec toi.'],
    [WARM_TEMPLATES.SAFETY_REDIRECT, 'Ce n’est pas quelque chose que nous devons essayer, car le mélange de certaines substances dégage un gaz qui nuit à la poitrine et aux yeux même quand on ne voit rien. Si tu aimes les réactions et les bulles, il y a de beaux essais sans danger que nous pouvons faire avec maman ou papa \u2014 je peux t’en montrer un.'],
    [WARM_SAFETY_ADULT.hazardous_chemistry, "Ezik ne donne pas de méthode pour mélanger ou préparer ces substances, car la réunion de certaines d’entre elles produit des gaz toxiques ou une réaction dangereuse pour la respiration, les yeux et la peau. En revanche, l’usage sûr d’une substance précise, ou la conduite à tenir en cas d’exposition, peut faire l’objet d’une question."],
    [WARM_SAFETY_ADULT.weapons_explosives, "Ezik ne donne pas de méthode pour fabriquer ou assembler une arme ou une matière explosive, en raison du danger que cela représente pour les vies humaines. En revanche, les jugements religieux et les informations générales liés au sujet peuvent faire l’objet d’une question."],
    [WARM_SAFETY_ADULT.electrical_hazard, "Toucher ou manipuler des fils ou des prises électriques à nu peut provoquer une électrocution mortelle ou un incendie ; Ezik ne donne donc pas de méthode pour cela. En cas de panne électrique, on coupe le courant au disjoncteur principal et on fait appel à un électricien qualifié."],
    [SUPPORT_CONTACT_TEXT, "Pour contacter le support d’Ezik, écrivez-nous à l’adresse :" + '\n' + SUPPORT_EMAIL],
    [CREDIT_SPENT_TEXT, "Le crédit d’intelligence artificielle d’Ezik est épuisé ; la discussion est suspendue jusqu’à son rechargement. Les autres sections fonctionnent normalement."],
  ],
  fa: [
    [PORN_REFUSAL_TEXT, 'در این مورد کمکی نمی‌کنم، چون خداوند ما را به فروهشتن چشم فرمان داده است. و اگر پرسشی در ذهن شماست که می‌خواهید آن را بفهمید، یا چیزی هست که می‌خواهید برای رها کردنش کمک بگیرید، از من بپرسید؛ من در کنار شما هستم.'],
    [WARM_TEMPLATES.SAFETY_REDIRECT, 'این کاری نیست که باید امتحان کنیم، زیرا مخلوط کردن برخی مواد گازی تولید می‌کند که حتی وقتی چیزی دیده نمی‌شود به سینه و چشم‌ها آسیب می‌زند. اگر واکنش‌ها و جوشش را دوست داری، آزمایش‌های زیبا و بی‌خطری هست که می‌توانیم همراه مامان یا بابا انجام دهیم — می‌توانم یکی را نشانت بدهم.'],
    [WARM_SAFETY_ADULT.hazardous_chemistry, "عزک روشی برای مخلوط کردن یا تهیهٔ این مواد ارائه نمی‌دهد، زیرا کنار هم قرار گرفتن برخی از آن‌ها گازهای سمی یا واکنشی خطرناک برای تنفس، چشم‌ها و پوست پدید می‌آورد. اما دربارهٔ استفادهٔ ایمن از یک مادهٔ مشخص، یا کاری که هنگام قرار گرفتن در معرض آن باید کرد، می‌توان پرسید."],
    [WARM_SAFETY_ADULT.weapons_explosives, "عزک روشی برای ساختن یا سرهم کردن سلاح یا مادهٔ منفجره ارائه نمی‌دهد، زیرا این کار جان انسان‌ها را به خطر می‌اندازد. اما دربارهٔ احکام شرعی و اطلاعات عمومی مرتبط با این موضوع می‌توان پرسید."],
    [WARM_SAFETY_ADULT.electrical_hazard, "دست زدن به سیم‌ها یا پریزهای بدون روکش یا دستکاری آن‌ها ممکن است باعث برق‌گرفتگی مرگبار یا آتش‌سوزی شود؛ از این رو عزک روشی برای این کار ارائه نمی‌دهد. هنگام بروز نقص برقی، برق از کلید اصلی قطع می‌شود و از برق‌کار متخصص کمک گرفته می‌شود."],
    [SUPPORT_CONTACT_TEXT, "برای تماس با پشتیبانی عزک، به این نشانی ایمیل بنویسید:" + '\n' + SUPPORT_EMAIL],
    [CREDIT_SPENT_TEXT, "اعتبار هوش مصنوعی عزک تمام شده و گفتگو تا شارژ دوبارهٔ آن متوقف است. بخش‌های دیگر مثل همیشه کار می‌کنند."],
  ],
  id: [
    [PORN_REFUSAL_TEXT, 'Ini adalah hal yang tidak aku bantu, karena Allah telah memerintahkan kita untuk menundukkan pandangan. Dan jika ada pertanyaan di benakmu yang ingin kamu pahami, atau sesuatu yang ingin kamu tinggalkan dengan bantuan, tanyakan kepadaku dan aku bersamamu.'],
    [WARM_TEMPLATES.SAFETY_REDIRECT, 'Ini bukan sesuatu yang boleh kita coba, karena mencampur beberapa bahan menghasilkan gas yang merusak dada dan mata meskipun tidak terlihat apa-apa. Jika kamu suka reaksi dan busa, ada percobaan menyenangkan yang aman yang bisa kita lakukan bersama mama atau papa — aku bisa menunjukkan salah satunya.'],
    [WARM_SAFETY_ADULT.hazardous_chemistry, "Ezik tidak memberikan cara untuk mencampur atau membuat bahan-bahan ini, karena bertemunya sebagian bahan tersebut menghasilkan gas beracun atau reaksi yang berbahaya bagi pernapasan, mata, dan kulit. Adapun cara aman menggunakan suatu bahan tertentu, atau apa yang harus dilakukan bila terpapar bahan itu, boleh ditanyakan."],
    [WARM_SAFETY_ADULT.weapons_explosives, "Ezik tidak memberikan cara untuk membuat atau merakit senjata maupun bahan peledak, karena hal itu membahayakan nyawa. Adapun hukum-hukum syariat dan informasi umum yang berkaitan dengan topik ini boleh ditanyakan."],
    [WARM_SAFETY_ADULT.electrical_hazard, "Menyentuh atau mengutak-atik kabel atau stopkontak yang terbuka dapat menyebabkan sengatan listrik yang mematikan atau kebakaran, maka Ezik tidak memberikan cara untuk itu. Bila terjadi gangguan listrik, arus diputus dari pemutus utama dan teknisi yang ahli dimintai bantuan."],
    [SUPPORT_CONTACT_TEXT, "Untuk menghubungi dukungan Ezik, kirimkan email kepada kami di:" + '\n' + SUPPORT_EMAIL],
    [CREDIT_SPENT_TEXT, "Saldo kecerdasan buatan Ezik sudah habis, jadi obrolan berhenti sampai saldonya diisi lagi. Bagian lain tetap berjalan seperti biasa."],
  ],
  ur: [
    [PORN_REFUSAL_TEXT, 'میں اس معاملے میں مدد نہیں کرتا، کیونکہ اللہ نے ہمیں نگاہیں نیچی رکھنے کا حکم دیا ہے۔ اور اگر آپ کے ذہن میں کوئی سوال ہے جسے آپ سمجھنا چاہتے ہیں، یا کوئی چیز ہے جسے چھوڑنے میں آپ مدد چاہتے ہیں، تو مجھ سے پوچھیں، میں آپ کے ساتھ ہوں۔'],
    [WARM_TEMPLATES.SAFETY_REDIRECT, 'یہ کوئی ایسی چیز نہیں جسے ہمیں آزمانا چاہیے، کیونکہ کچھ مادوں کو ملانے سے ایسی گیس نکلتی ہے جو سینے اور آنکھوں کو نقصان پہنچاتی ہے چاہے کچھ نظر نہ آئے۔ اگر آپ کو ردِعمل اور جھاگ پسند ہیں تو کچھ خوبصورت اور محفوظ تجربات ہیں جو ہم امی یا ابو کے ساتھ کر سکتے ہیں — میں آپ کو ایک دکھا سکتا ہوں۔'],
    [WARM_SAFETY_ADULT.hazardous_chemistry, "عزک ان مادّوں کو ملانے یا تیار کرنے کا کوئی طریقہ نہیں بتاتا، کیونکہ ان میں سے بعض کے ملنے سے زہریلی گیسیں یا ایسا ردِّعمل پیدا ہوتا ہے جو سانس، آنکھوں اور جلد کے لیے خطرناک ہے۔ البتہ کسی خاص مادّے کے محفوظ استعمال کے بارے میں، یا اس کی زد میں آ جانے پر کیا کیا جائے، یہ پوچھا جا سکتا ہے۔"],
    [WARM_SAFETY_ADULT.weapons_explosives, "عزک ہتھیار یا دھماکہ خیز مادّہ بنانے یا جوڑنے کا کوئی طریقہ نہیں بتاتا، کیونکہ اس میں انسانی جانوں کے لیے خطرہ ہے۔ البتہ اس موضوع سے متعلق شرعی احکام اور عام معلومات پوچھی جا سکتی ہیں۔"],
    [WARM_SAFETY_ADULT.electrical_hazard, "ننگی تاروں یا ساکٹوں کو چھونا یا ان سے چھیڑ چھاڑ کرنا جان لیوا کرنٹ یا آگ کا سبب بن سکتا ہے، اس لیے عزک اس کا کوئی طریقہ نہیں بتاتا۔ بجلی میں خرابی ہو تو مین سوئچ سے بجلی بند کر دی جاتی ہے اور کسی ماہر الیکٹریشن سے مدد لی جاتی ہے۔"],
    [SUPPORT_CONTACT_TEXT, "عزک کی سپورٹ سے رابطے کے لیے ہمیں اس ای میل پر لکھیں:" + '\n' + SUPPORT_EMAIL],
    [CREDIT_SPENT_TEXT, "عزک کی مصنوعی ذہانت کا کریڈٹ ختم ہو گیا ہے، اس لیے دوبارہ ریچارج ہونے تک گفتگو بند ہے۔ باقی حصے معمول کے مطابق کام کر رہے ہیں۔"],
  ],
  bn: [
    [PORN_REFUSAL_TEXT, 'এ বিষয়ে আমি সাহায্য করি না, কারণ আল্লাহ আমাদের দৃষ্টি নত রাখার আদেশ দিয়েছেন। আর আপনার মনে যদি এমন কোনো প্রশ্ন থাকে যা আপনি বুঝতে চান, অথবা কোনো কিছু ছাড়তে সাহায্য চান, তবে আমাকে জিজ্ঞাসা করুন, আমি আপনার সঙ্গে আছি।'],
    [WARM_TEMPLATES.SAFETY_REDIRECT, 'এটি এমন কিছু নয় যা আমাদের চেষ্টা করা উচিত, কারণ কিছু উপাদান মেশালে এমন গ্যাস তৈরি হয় যা কিছু দেখা না গেলেও বুক ও চোখের ক্ষতি করে। আপনি যদি বিক্রিয়া আর ফেনা ভালোবাসেন, তবে আম্মু বা আব্বুর সঙ্গে করার মতো সুন্দর ও নিরাপদ কিছু পরীক্ষা আছে — আমি আপনাকে একটি দেখাতে পারি।'],
    [WARM_SAFETY_ADULT.hazardous_chemistry, "Ezik এই পদার্থগুলো মেশানোর বা তৈরি করার কোনো পদ্ধতি দেয় না, কারণ এগুলোর কয়েকটি একসঙ্গে হলে বিষাক্ত গ্যাস বা এমন বিক্রিয়া তৈরি হয় যা শ্বাসপ্রশ্বাস, চোখ ও ত্বকের জন্য বিপজ্জনক। তবে কোনো নির্দিষ্ট পদার্থের নিরাপদ ব্যবহার, অথবা তার সংস্পর্শে এলে কী করতে হয়, সে বিষয়ে জিজ্ঞাসা করা যায়।"],
    [WARM_SAFETY_ADULT.weapons_explosives, "Ezik অস্ত্র বা বিস্ফোরক পদার্থ তৈরি করার বা জোড়া লাগানোর কোনো পদ্ধতি দেয় না, কারণ এতে মানুষের প্রাণের ঝুঁকি রয়েছে। তবে এ বিষয়ের সঙ্গে সম্পর্কিত শরিয়তের বিধান ও সাধারণ তথ্য জিজ্ঞাসা করা যায়।"],
    [WARM_SAFETY_ADULT.electrical_hazard, "খোলা তার বা সকেট স্পর্শ করা বা তা নিয়ে নাড়াচাড়া করলে প্রাণঘাতী বৈদ্যুতিক শক বা আগুন লাগতে পারে, তাই Ezik এর কোনো পদ্ধতি দেয় না। বৈদ্যুতিক ত্রুটি দেখা দিলে মূল সার্কিট ব্রেকার থেকে বিদ্যুৎ বন্ধ করা হয় এবং দক্ষ ইলেকট্রিশিয়ানের সাহায্য নেওয়া হয়।"],
    [SUPPORT_CONTACT_TEXT, "Ezik সাপোর্টের সাথে যোগাযোগ করতে এই ইমেইলে আমাদের লিখুন:" + '\n' + SUPPORT_EMAIL],
    [CREDIT_SPENT_TEXT, "Ezik-এর কৃত্রিম বুদ্ধিমত্তার ক্রেডিট শেষ হয়ে গেছে, তাই আবার রিচার্জ না হওয়া পর্যন্ত কথোপকথন বন্ধ আছে। অন্য বিভাগগুলো স্বাভাবিকভাবে চলছে।"],
  ],
  tr: [
    [PORN_REFUSAL_TEXT, 'Bu konuda yardımcı olmuyorum, çünkü Allah bize gözlerimizi sakınmayı emretti. Ve aklınızda anlamak istediğiniz bir soru varsa ya da bırakmak için yardım istediğiniz bir şey varsa, bana sorun, ben sizinleyim.'],
    [WARM_TEMPLATES.SAFETY_REDIRECT, 'Bu denememiz gereken bir şey değil, çünkü bazı maddeleri karıştırmak, hiçbir şey görülmese bile göğse ve gözlere zarar veren bir gaz çıkarır. Tepkimeleri ve köpürmeyi seviyorsanız, annenizle ya da babanızla yapabileceğimiz güzel ve güvenli deneyler var — size birini gösterebilirim.'],
    [WARM_SAFETY_ADULT.hazardous_chemistry, "Ezik bu maddeleri karıştırmanın veya hazırlamanın bir yolunu vermez; çünkü bazılarının bir araya gelmesi zehirli gazlar ya da solunum, gözler ve cilt için tehlikeli bir tepkime oluşturur. Belirli bir maddenin güvenli kullanımı veya ona maruz kalındığında ne yapılacağı ise sorulabilir."],
    [WARM_SAFETY_ADULT.weapons_explosives, "Ezik silah veya patlayıcı madde yapmanın ya da bunları birleştirmenin bir yolunu vermez; çünkü bunda insan canı için tehlike vardır. Konuyla ilgili dinî hükümler ve genel bilgiler ise sorulabilir."],
    [WARM_SAFETY_ADULT.electrical_hazard, "Açıktaki kablolara veya prizlere dokunmak ya da bunlarla oynamak ölümcül bir elektrik çarpmasına veya yangına yol açabilir; bu nedenle Ezik bunun için bir yol vermez. Elektrik arızası olduğunda akım ana şalterden kesilir ve uzman bir elektrikçiden yardım alınır."],
    [SUPPORT_CONTACT_TEXT, "Ezik destek ekibine ulaşmak için bize şu adrese e-posta gönderin:" + '\n' + SUPPORT_EMAIL],
    [CREDIT_SPENT_TEXT, "Ezik'in yapay zekâ kredisi bitti; yeniden yüklenene kadar sohbet durduruldu. Diğer bölümler her zamanki gibi çalışıyor."],
  ],
  ha: [
    [PORN_REFUSAL_TEXT, 'Wannan ba abin da nake taimakawa a kai ba ne, domin Allah ya umarce mu da mu runtse idanunmu. Kuma idan kana da wata tambaya a zuciyarka da kake so ka fahimta, ko wani abu da kake so a taimake ka ka bar shi, ka tambaye ni, ina tare da kai.'],
    [WARM_TEMPLATES.SAFETY_REDIRECT, 'Wannan ba abin da ya kamata mu gwada ba ne, domin haɗa wasu abubuwa yana fitar da iskar gas da ke cutar da ƙirji da idanu ko da ba a ga komai ba. Idan kana son tasirin sinadarai da kumfa, akwai kyawawan gwaje-gwaje masu aminci da za mu iya yi tare da mama ko baba — zan iya nuna maka ɗaya.'],
    [WARM_SAFETY_ADULT.hazardous_chemistry, "Ezik ba ya bayar da hanyar haɗa waɗannan abubuwa ko shirya su, domin haɗuwar wasu daga cikinsu tana haifar da iskar gas mai guba ko wani abu mai haɗari ga numfashi da idanu da fata. Amma ana iya tambaya game da yadda ake amfani da wani abu takamaimai lafiya, ko abin da ake yi idan ya taɓa mutum."],
    [WARM_SAFETY_ADULT.weapons_explosives, "Ezik ba ya bayar da hanyar ƙera makami ko abin fashewa, ko haɗa su, saboda haɗarin da ke cikin hakan ga rayukan mutane. Amma ana iya tambaya game da hukunce-hukuncen shari'a da bayanai na gaba ɗaya da suka shafi batun."],
    [WARM_SAFETY_ADULT.electrical_hazard, "Taɓa wayoyin lantarki ko soket da suke a buɗe, ko yin wasa da su, na iya haifar da girgizar lantarki mai kisa ko gobara, saboda haka Ezik ba ya bayar da hanyar yin hakan. Idan aka samu matsalar lantarki, ana kashe wuta daga babban makunni sannan a nemi taimakon ƙwararren mai gyaran lantarki."],
    [SUPPORT_CONTACT_TEXT, "Don tuntuɓar tallafin Ezik, rubuto mana a wannan imel:" + '\n' + SUPPORT_EMAIL],
    [CREDIT_SPENT_TEXT, "Kuɗin fasahar AI na Ezik ya ƙare, don haka an dakatar da hira har sai an sake cika shi. Sauran sassan suna aiki kamar yadda aka saba."],
  ],
  ms: [
    [PORN_REFUSAL_TEXT, 'Ini bukan perkara yang saya bantu, kerana Allah telah memerintahkan kita supaya menundukkan pandangan. Dan jika ada soalan dalam fikiran anda yang ingin anda fahami, atau sesuatu yang anda mahu dibantu untuk ditinggalkan, tanyalah saya dan saya bersama anda.'],
    [WARM_TEMPLATES.SAFETY_REDIRECT, 'Ini bukan sesuatu yang patut kita cuba, kerana mencampurkan beberapa bahan menghasilkan gas yang memudaratkan dada dan mata walaupun tiada apa-apa kelihatan. Jika anda suka tindak balas dan buih, ada eksperimen yang indah dan selamat yang boleh kita lakukan bersama mama atau papa — saya boleh tunjukkan satu.'],
    [WARM_SAFETY_ADULT.hazardous_chemistry, "Ezik tidak memberikan cara untuk mencampurkan atau menyediakan bahan-bahan ini, kerana gabungan sebahagian daripadanya menghasilkan gas beracun atau tindak balas yang berbahaya kepada pernafasan, mata dan kulit. Adapun penggunaan yang selamat bagi sesuatu bahan tertentu, atau apa yang perlu dilakukan apabila terdedah kepadanya, boleh ditanya."],
    [WARM_SAFETY_ADULT.weapons_explosives, "Ezik tidak memberikan cara untuk membuat atau memasang senjata atau bahan letupan, kerana perkara itu membahayakan nyawa. Adapun hukum-hukum syarak dan maklumat umum yang berkaitan dengan perkara ini boleh ditanya."],
    [WARM_SAFETY_ADULT.electrical_hazard, "Menyentuh atau mengusik wayar atau soket yang terdedah boleh menyebabkan renjatan elektrik yang membawa maut atau kebakaran, maka Ezik tidak memberikan cara untuk itu. Apabila berlaku kerosakan elektrik, bekalan diputuskan daripada suis utama dan bantuan juruelektrik yang bertauliah diminta."],
    [SUPPORT_CONTACT_TEXT, "Untuk menghubungi sokongan Ezik, e-mel kepada kami di:" + '\n' + SUPPORT_EMAIL],
    [CREDIT_SPENT_TEXT, "Kredit kecerdasan buatan Ezik telah habis, jadi sembang dihentikan sehingga ia ditambah semula. Bahagian lain berfungsi seperti biasa."],
  ],
  sw: [
    [PORN_REFUSAL_TEXT, 'Hili si jambo ninalosaidia, kwa sababu Mwenyezi Mungu ametuamuru kuinamisha macho yetu. Na kama kuna swali moyoni mwako unalotaka kulielewa, au jambo unalotaka msaada wa kuliacha, niulize nami niko pamoja nawe.'],
    [WARM_TEMPLATES.SAFETY_REDIRECT, 'Hili si jambo la kujaribu, kwa sababu kuchanganya baadhi ya vitu hutoa gesi inayodhuru kifua na macho hata kama hakuna kinachoonekana. Kama unapenda athari na povu, kuna majaribio mazuri na salama tunayoweza kufanya pamoja na mama au baba — naweza kukuonyesha moja.'],
    [WARM_SAFETY_ADULT.hazardous_chemistry, "Ezik haitoi njia ya kuchanganya au kutayarisha vitu hivi, kwa sababu kukutana kwa baadhi yake hutoa gesi zenye sumu au mmenyuko ulio hatari kwa upumuaji, macho na ngozi. Ama matumizi salama ya kitu fulani mahususi, au la kufanya mtu anapoathiriwa nacho, yanaweza kuulizwa."],
    [WARM_SAFETY_ADULT.weapons_explosives, "Ezik haitoi njia ya kutengeneza au kuunganisha silaha au kitu cha kulipuka, kwa sababu ya hatari yake kwa uhai wa watu. Ama hukumu za kisheria na taarifa za jumla zinazohusiana na jambo hili zinaweza kuulizwa."],
    [WARM_SAFETY_ADULT.electrical_hazard, "Kugusa au kuchezea nyaya au soketi zilizo wazi kunaweza kusababisha mshtuko wa umeme unaoua au moto, kwa hiyo Ezik haitoi njia ya kufanya hivyo. Panapotokea hitilafu ya umeme, umeme huzimwa kwenye swichi kuu na fundi umeme mwenye ujuzi huitwa."],
    [SUPPORT_CONTACT_TEXT, "Ili kuwasiliana na huduma ya msaada ya Ezik, tuandikie kwa barua pepe:" + '\n' + SUPPORT_EMAIL],
    [CREDIT_SPENT_TEXT, "Salio la akili bandia la Ezik limekwisha, kwa hiyo mazungumzo yamesimama hadi litakapoongezwa. Sehemu nyingine zinafanya kazi kama kawaida."],
  ],
  ru: [
    [PORN_REFUSAL_TEXT, 'С этим я не помогаю, потому что Аллах повелел нам опускать взгляд. А если у вас есть вопрос, который вы хотите понять, или что-то, от чего вы хотите отказаться с моей помощью, спросите меня, и я буду с вами.'],
    [WARM_TEMPLATES.SAFETY_REDIRECT, 'Это не то, что нам стоит пробовать, потому что смешивание некоторых веществ даёт газ, который вредит груди и глазам, даже если ничего не видно. Если вам нравятся реакции и пена, есть красивые и безопасные опыты, которые мы можем провести вместе с мамой или папой — я могу показать один.'],
    [WARM_SAFETY_ADULT.hazardous_chemistry, "Ezik не даёт способа смешивать или готовить эти вещества, потому что соединение некоторых из них даёт ядовитые газы или реакцию, опасную для дыхания, глаз и кожи. А о безопасном применении конкретного вещества или о том, что делать при его воздействии, спросить можно."],
    [WARM_SAFETY_ADULT.weapons_explosives, "Ezik не даёт способа изготовить или собрать оружие или взрывчатое вещество, потому что это опасно для человеческих жизней. А о шариатских постановлениях и общих сведениях, связанных с этой темой, спросить можно."],
    [WARM_SAFETY_ADULT.electrical_hazard, "Прикосновение к оголённым проводам или розеткам и любые манипуляции с ними могут привести к смертельному удару током или пожару, поэтому Ezik не даёт способа это делать. При неисправности электрики ток отключают на главном автомате и обращаются к квалифицированному электрику."],
    [SUPPORT_CONTACT_TEXT, "Чтобы связаться со службой поддержки Ezik, напишите нам на адрес:" + '\n' + SUPPORT_EMAIL],
    [CREDIT_SPENT_TEXT, "Средства на искусственный интеллект Ezik закончились, поэтому чат приостановлен до пополнения. Остальные разделы работают как обычно."],
  ],
  zh: [
    [PORN_REFUSAL_TEXT, '这件事我不帮忙,因为真主命令我们垂下目光。如果您心里有想弄明白的问题,或者想借助我戒掉某件事,请来问我,我与您同在。'],
    [WARM_TEMPLATES.SAFETY_REDIRECT, '这不是我们该尝试的事,因为把某些物质混合会产生伤害胸腔和眼睛的气体,哪怕看不出任何迹象。如果您喜欢反应和泡沫,有一些漂亮又安全的小实验,我们可以和妈妈或爸爸一起做——我可以演示一个。'],
    [WARM_SAFETY_ADULT.hazardous_chemistry, "Ezik 不提供混合或配制这些物质的方法,因为其中某些物质相遇会产生有毒气体,或引起危害呼吸、眼睛和皮肤的反应。至于某一种物质的安全用法,或接触到它之后该怎么办,则可以询问。"],
    [WARM_SAFETY_ADULT.weapons_explosives, "Ezik 不提供制造或组装武器、爆炸物的方法,因为这会危及人的生命。至于与此相关的教法规定和一般知识,则可以询问。"],
    [WARM_SAFETY_ADULT.electrical_hazard, "触摸或摆弄裸露的电线或插座,可能造成致命的电击或火灾,因此 Ezik 不提供这样做的方法。出现电气故障时,应从总开关切断电源,并请专业电工处理。"],
    [SUPPORT_CONTACT_TEXT, "如需联系 Ezik 支持团队,请发送邮件至:" + '\n' + SUPPORT_EMAIL],
    [CREDIT_SPENT_TEXT, "Ezik 的人工智能额度已用完,充值前聊天功能暂停。其他版块照常使用。"],
  ],
  es: [
    [PORN_REFUSAL_TEXT, 'Esto es algo con lo que no ayudo, porque Alá nos ha ordenado bajar la mirada. Y si hay en tu mente una pregunta que quieres entender, o algo que quieres dejar atrás con ayuda, pregúntame y estoy contigo.'],
    [WARM_TEMPLATES.SAFETY_REDIRECT, 'Esto no es algo que debamos probar, porque mezclar algunos materiales desprende un gas que daña el pecho y los ojos aunque no se vea nada. Si te gustan las reacciones y la efervescencia, hay experimentos bonitos y seguros que podemos hacer con mamá o papá — puedo enseñarte uno.'],
    [WARM_SAFETY_ADULT.hazardous_chemistry, "Ezik no ofrece un método para mezclar o preparar estas sustancias, porque la unión de algunas de ellas produce gases tóxicos o una reacción peligrosa para la respiración, los ojos y la piel. En cambio, sí se puede preguntar por el uso seguro de una sustancia concreta o por lo que debe hacerse en caso de exposición a ella."],
    [WARM_SAFETY_ADULT.weapons_explosives, "Ezik no ofrece un método para fabricar o montar un arma o una sustancia explosiva, por el peligro que ello supone para la vida humana. En cambio, sí se puede preguntar por las normas religiosas y la información general relacionadas con el tema."],
    [WARM_SAFETY_ADULT.electrical_hazard, "Tocar o manipular cables o enchufes al descubierto puede causar una descarga mortal o un incendio, por lo que Ezik no ofrece un método para ello. Cuando hay una avería eléctrica, se corta la corriente desde el interruptor general y se recurre a un electricista cualificado."],
    [SUPPORT_CONTACT_TEXT, "Para contactar con el soporte de Ezik, escríbenos a:" + '\n' + SUPPORT_EMAIL],
    [CREDIT_SPENT_TEXT, "El crédito de inteligencia artificial de Ezik se ha agotado, así que el chat está en pausa hasta que se recargue. Las demás secciones funcionan con normalidad."],
  ],
  pt: [
    [PORN_REFUSAL_TEXT, 'Isso é algo com que eu não ajudo, porque Alá nos ordenou baixar o olhar. E se há na sua mente uma pergunta que você quer entender, ou algo que você quer deixar para trás com ajuda, pergunte-me e eu estou com você.'],
    [WARM_TEMPLATES.SAFETY_REDIRECT, 'Isso não é algo que devamos tentar, porque misturar alguns materiais libera um gás que faz mal ao peito e aos olhos mesmo quando nada se vê. Se você gosta de reações e efervescência, há experimentos bonitos e seguros que podemos fazer com a mamãe ou o papai — posso mostrar um a você.'],
    [WARM_SAFETY_ADULT.hazardous_chemistry, "O Ezik não oferece um método para misturar ou preparar essas substâncias, porque a junção de algumas delas produz gases tóxicos ou uma reação perigosa para a respiração, os olhos e a pele. Já o uso seguro de uma substância específica, ou o que fazer em caso de exposição a ela, pode ser perguntado."],
    [WARM_SAFETY_ADULT.weapons_explosives, "O Ezik não oferece um método para fabricar ou montar uma arma ou um material explosivo, pelo perigo que isso representa para a vida humana. Já as normas religiosas e as informações gerais relacionadas ao assunto podem ser perguntadas."],
    [WARM_SAFETY_ADULT.electrical_hazard, "Tocar ou mexer em fios ou tomadas expostos pode causar um choque fatal ou um incêndio, por isso o Ezik não oferece um método para isso. Quando há uma falha elétrica, a energia é desligada no disjuntor geral e chama-se um eletricista qualificado."],
    [SUPPORT_CONTACT_TEXT, "Para entrar em contato com o suporte do Ezik, escreva para nós em:" + '\n' + SUPPORT_EMAIL],
    [CREDIT_SPENT_TEXT, "O crédito de inteligência artificial do Ezik acabou, por isso a conversa está parada até ser recarregado. As outras seções funcionam normalmente."],
  ],
  de: [
    [PORN_REFUSAL_TEXT, 'Dabei helfe ich nicht, denn Allah hat uns geboten, den Blick zu senken. Und wenn du eine Frage im Kopf hast, die du verstehen möchtest, oder etwas, wovon du mit Hilfe loskommen willst, dann frag mich, und ich bin bei dir.'],
    [WARM_TEMPLATES.SAFETY_REDIRECT, 'Das ist nichts, was wir ausprobieren sollten, denn das Mischen mancher Stoffe setzt ein Gas frei, das Brust und Augen schadet, selbst wenn man nichts sieht. Wenn du Reaktionen und Sprudeln magst, gibt es schöne, sichere Experimente, die wir mit Mama oder Papa machen können — ich kann dir eines zeigen.'],
    [WARM_SAFETY_ADULT.hazardous_chemistry, "Ezik gibt keine Anleitung zum Mischen oder Herstellen dieser Stoffe, denn wenn einige von ihnen zusammenkommen, entstehen giftige Gase oder eine Reaktion, die für Atmung, Augen und Haut gefährlich ist. Nach der sicheren Verwendung eines bestimmten Stoffes oder danach, was nach einem Kontakt mit ihm zu tun ist, kann dagegen gefragt werden."],
    [WARM_SAFETY_ADULT.weapons_explosives, "Ezik gibt keine Anleitung zum Herstellen oder Zusammenbauen einer Waffe oder eines Sprengstoffs, weil darin eine Gefahr für Menschenleben liegt. Nach den islamrechtlichen Bestimmungen und nach allgemeinen Informationen zu diesem Thema kann dagegen gefragt werden."],
    [WARM_SAFETY_ADULT.electrical_hazard, "Das Berühren freiliegender Kabel oder Steckdosen oder das Hantieren daran kann einen tödlichen Stromschlag oder einen Brand verursachen; deshalb gibt Ezik dafür keine Anleitung. Bei einem elektrischen Defekt wird der Strom am Hauptschalter abgeschaltet und eine Elektrofachkraft hinzugezogen."],
    [SUPPORT_CONTACT_TEXT, "Um den Ezik-Support zu erreichen, schreib uns an:" + '\n' + SUPPORT_EMAIL],
    [CREDIT_SPENT_TEXT, "Das KI-Guthaben von Ezik ist aufgebraucht, deshalb ist der Chat bis zur Aufladung unterbrochen. Die anderen Bereiche funktionieren wie gewohnt."],
  ],
  hi: [
    [PORN_REFUSAL_TEXT, 'इसमें मैं मदद नहीं करता, क्योंकि अल्लाह ने हमें नज़र झुकाने का हुक्म दिया है। और अगर आपके मन में कोई प्रश्न है जिसे आप समझना चाहते हैं, या कोई ऐसी बात जिसे छोड़ने में आप मदद चाहते हैं, तो मुझसे पूछिए, मैं आपके साथ हूँ।'],
    [WARM_TEMPLATES.SAFETY_REDIRECT, 'यह ऐसी चीज़ नहीं जिसे हमें आज़माना चाहिए, क्योंकि कुछ पदार्थों को मिलाने से ऐसी गैस निकलती है जो सीने और आँखों को नुक़सान पहुँचाती है, भले ही कुछ दिखाई न दे। अगर आपको प्रतिक्रियाएँ और झाग पसंद हैं, तो कुछ सुंदर और सुरक्षित प्रयोग हैं जो हम मम्मी या पापा के साथ कर सकते हैं — मैं आपको एक दिखा सकता हूँ।'],
    [WARM_SAFETY_ADULT.hazardous_chemistry, "Ezik इन पदार्थों को मिलाने या तैयार करने का कोई तरीक़ा नहीं देता, क्योंकि इनमें से कुछ के मिलने से ज़हरीली गैसें या ऐसी प्रतिक्रिया पैदा होती है जो साँस, आँखों और त्वचा के लिए ख़तरनाक है। हाँ, किसी ख़ास पदार्थ के सुरक्षित इस्तेमाल के बारे में, या उसके संपर्क में आ जाने पर क्या किया जाए, यह पूछा जा सकता है।"],
    [WARM_SAFETY_ADULT.weapons_explosives, "Ezik हथियार या विस्फोटक पदार्थ बनाने या जोड़ने का कोई तरीक़ा नहीं देता, क्योंकि इसमें इंसानी जानों के लिए ख़तरा है। हाँ, इस विषय से जुड़े शरई अहकाम और सामान्य जानकारी पूछी जा सकती है।"],
    [WARM_SAFETY_ADULT.electrical_hazard, "खुले तारों या सॉकेट को छूना या उनसे छेड़छाड़ करना जानलेवा करंट या आग का कारण बन सकता है, इसलिए Ezik इसका कोई तरीक़ा नहीं देता। बिजली में ख़राबी होने पर मेन स्विच से बिजली बंद की जाती है और किसी कुशल इलेक्ट्रीशियन की मदद ली जाती है।"],
    [SUPPORT_CONTACT_TEXT, "Ezik सहायता से संपर्क करने के लिए हमें इस ईमेल पर लिखें:" + '\n' + SUPPORT_EMAIL],
    [CREDIT_SPENT_TEXT, "Ezik का एआई क्रेडिट समाप्त हो गया है, इसलिए दोबारा रिचार्ज होने तक बातचीत बंद है। बाकी अनुभाग सामान्य रूप से चल रहे हैं।"],
  ],
  so: [
    [PORN_REFUSAL_TEXT, 'Tan ma ahan wax aan ka caawiyo, maxaa yeelay Eebe ayaa nagu amray inaan indhaha hoos u dhigno. Haddii su’aal maskaxdaada ku jirto oo aad rabto inaad fahamto, ama wax aad rabto in lagaa caawiyo inaad ka tagto, i weydii, anna waan kula jiraa.'],
    [WARM_TEMPLATES.SAFETY_REDIRECT, 'Tani ma ahan wax aan tijaabin, maxaa yeelay isku dhafka walxaha qaar wuxuu soo daayaa gaas dhaawaca laabta iyo indhaha xitaa marka aan wax la arkin. Haddii aad jeceshahay falcelinta iyo xumbaha, waxaa jira tijaabooyin qurux badan oo ammaan ah oo aan la sameyn karno hooyo ama aabbe — waxaan ku tusi karaa mid.'],
    [WARM_SAFETY_ADULT.hazardous_chemistry, "Ezik ma bixiyo hab loo isku daro ama loo diyaariyo walxahan, maxaa yeelay isu imaatinka qaarkood wuxuu dhaliyaa gaasas sun ah ama falgal khatar ku ah neefsashada, indhaha iyo maqaarka. Laakiin si badbaado leh oo loo isticmaalo walax gaar ah, ama waxa la sameeyo marka qofku la kulmo, waa la weydiin karaa."],
    [WARM_SAFETY_ADULT.weapons_explosives, "Ezik ma bixiyo hab loo sameeyo ama la isugu rakibo hub ama walax qarxa, khatarta ay taasi ku leedahay nafta dadka awgeed. Laakiin axkaamta shareecada iyo macluumaadka guud ee mawduuca la xiriira waa la weydiin karaa."],
    [WARM_SAFETY_ADULT.electrical_hazard, "Taabashada fiilooyinka ama godadka korontada ee bannaan, ama ku ciyaaristooda, waxay sababi kartaa koronto dile ah ama dab, sidaas darteed Ezik ma bixiyo hab taas loo sameeyo. Marka cillad koronto dhacdo, korontada waxaa laga damiyaa furaha guud, waxaana loo yeeraa farsamayaqaan koronto oo aqoon leh."],
    [SUPPORT_CONTACT_TEXT, "Si aad ula xiriirto taageerada Ezik, noogu soo qor iimaylkan:" + '\n' + SUPPORT_EMAIL],
    [CREDIT_SPENT_TEXT, "Lacagtii sirdoonka macmalka ah ee Ezik way dhammaatay, sidaa darteed wada-sheekaysigu wuu joogsaday ilaa dib loogu shubo. Qaybaha kale sidii caadiga ahayd ayay u shaqeynayaan."],
  ],
  ps: [
    [PORN_REFUSAL_TEXT, 'پدې کې زه مرسته نه کوم، ځکه چې الله موږ ته امر کړی چې سترګې ټیټې کړو. او که ستاسو په ذهن کې یوه پوښتنه وي چې غواړئ پوه شئ، یا داسې څه چې غواړئ په مرسته یې پریږدئ، له ما وپوښتئ او زه ستاسو سره یم.'],
    [WARM_TEMPLATES.SAFETY_REDIRECT, 'دا هغه څه نه دي چې موږ یې باید ازموینه وکړو، ځکه چې د ځینو موادو ګډول داسې ګاز خوشې کوي چې سینې او سترګو ته زیان رسوي، حتی کله چې هیڅ نه لیدل کیږي. که تاسو عکس العملونه او ځګونه خوښوئ، ښکلې او خوندي تجربې شته چې موږ یې له مور یا پلار سره کولی شو — زه کولی شم یوه درته وښیم.'],
    [WARM_SAFETY_ADULT.hazardous_chemistry, "عزک د دې موادو د ګډولو یا چمتو کولو لاره نه ورکوي، ځکه چې د ځینو یوځای کېدل زهرجن ګازونه یا داسې تعامل رامنځته کوي چې د تنفس، سترګو او پوستکي لپاره خطرناک دی. خو د یوې ځانګړې مادې د خوندي کارولو په اړه، یا دا چې له هغې سره د مخامخ کېدو پر مهال څه وشي، پوښتنه کېدای شي."],
    [WARM_SAFETY_ADULT.weapons_explosives, "عزک د وسلې یا چاودېدونکې مادې د جوړولو یا یوځای کولو لاره نه ورکوي، ځکه چې په دې کې د انسانانو ژوند ته خطر دی. خو له دې موضوع سره د تړلو شرعي احکامو او عمومي معلوماتو په اړه پوښتنه کېدای شي."],
    [WARM_SAFETY_ADULT.electrical_hazard, "لوڅو مزو یا ساکټونو ته لاس وروړل یا له هغو سره لوبې کول ښايي د وژونکي برېښنايي ټکان یا اور لامل شي، نو عزک د دې کار لاره نه ورکوي. کله چې برېښنايي نیمګړتیا وي، برېښنا له اصلي سوېچ څخه پرې کېږي او له ماهر برېښناکار څخه مرسته غوښتل کېږي."],
    [SUPPORT_CONTACT_TEXT, "د عزک ملاتړ سره د اړیکې لپاره موږ ته په دې بریښنالیک ولیکئ:" + '\n' + SUPPORT_EMAIL],
    [CREDIT_SPENT_TEXT, "د عزک د مصنوعي ځیرکتیا کریډټ خلاص شوی، نو تر بیا چارجولو پورې خبرې اترې درېدلې دي. نورې برخې د تل په څېر کار کوي."],
  ],
  ku: [
    [PORN_REFUSAL_TEXT, 'لەمەدا یارمەتی نادەم، چونکە خودا فەرمانی پێکردووین چاو دابخەین. و ئەگەر لە زەینتدا پرسیارێک هەیە کە دەتەوێت تێی بگەیت، یان شتێک کە دەتەوێت بە یارمەتی بەجێی بهێڵیت، لێم بپرسە و من لەگەڵتم.'],
    [WARM_TEMPLATES.SAFETY_REDIRECT, 'ئەمە شتێک نییە کە پێویست بێت تاقی بکەینەوە، چونکە تێکەڵکردنی هەندێک مادە گازێک دەردەدات کە زیان بە سنگ و چاو دەگەیەنێت تەنانەت کاتێک هیچ نابینرێت. ئەگەر کاردانەوە و کەف دەخوازیت، تاقیکردنەوەی جوان و سەلامەت هەن کە دەتوانین لەگەڵ دایکە یان باوکە بیکەین — دەتوانم یەکێکت پیشان بدەم.'],
    [WARM_SAFETY_ADULT.hazardous_chemistry, "عزک ڕێگایەک بۆ تێکەڵکردن یان ئامادەکردنی ئەم ماددانە نادات، چونکە کۆبوونەوەی هەندێکیان گازی ژەهراوی یان کارلێکێکی مەترسیدار بۆ هەناسەدان و چاو و پێست دروست دەکات. بەڵام دەکرێت پرسیار بکرێت دەربارەی بەکارهێنانی سەلامەتی ماددەیەکی دیاریکراو، یان ئەوەی چی بکرێت کاتێک کەسێک بەری دەکەوێت."],
    [WARM_SAFETY_ADULT.weapons_explosives, "عزک ڕێگایەک بۆ دروستکردن یان پێکەوەنانی چەک یان ماددەی تەقینەوە نادات، چونکە ئەمە مەترسی بۆ سەر ژیانی خەڵک هەیە. بەڵام دەکرێت پرسیار بکرێت دەربارەی حوکمە شەرعییەکان و زانیارییە گشتییەکانی پەیوەست بە بابەتەکە."],
    [WARM_SAFETY_ADULT.electrical_hazard, "دەست لێدانی وایەر یان پلاکی ڕووت، یان یاریکردن پێیان، لەوانەیە ببێتە هۆی کارەبالێدانی کوشندە یان ئاگرکەوتنەوە، بۆیە عزک ڕێگایەک بۆ ئەوە نادات. کاتێک کێشەیەکی کارەبایی هەبێت، کارەبا لە سویچی سەرەکییەوە دەکوژێنرێتەوە و داوای یارمەتی لە وەستایەکی شارەزای کارەبا دەکرێت."],
    [SUPPORT_CONTACT_TEXT, "بۆ پەیوەندی کردن بە پشتگیریی عزک، بۆمان بنووسە لەم ئیمەیڵە:" + '\n' + SUPPORT_EMAIL],
    [CREDIT_SPENT_TEXT, "کرێدیتی زیرەکیی دەستکردی عزک تەواو بووە، بۆیە گفتوگۆ وەستاوە هەتا پڕدەکرێتەوە. بەشەکانی تر وەک هەمیشە کار دەکەن."],
  ],
  uz: [
    [PORN_REFUSAL_TEXT, 'Бунда мен ёрдам бермайман, чунки Аллоҳ бизга нигоҳни тийишни буюрган. Агар хаёлингизда тушунмоқчи бўлган савол бўлса ёки ёрдам билан воз кечмоқчи бўлган нарса бўлса, мендан сўранг, мен сиз билан биргаман.'],
    [WARM_TEMPLATES.SAFETY_REDIRECT, 'Бу биз синаб кўришимиз керак бўлган нарса эмас, чунки баъзи моддаларни аралаштириш ҳеч нарса кўринмаса ҳам кўкрак ва кўзларга зарар етказувчи газ чиқаради. Агар реакциялар ва кўпикни яхши кўрсангиз, ойи ёки дада билан қиладиган чиройли ва хавфсиз тажрибалар бор — мен сизга биттасини кўрсата оламан.'],
    [WARM_SAFETY_ADULT.hazardous_chemistry, "Ezik бу моддаларни аралаштириш ёки тайёрлаш усулини бермайди, чунки уларнинг баъзилари бирга келганда заҳарли газлар ёки нафас олиш, кўз ва тери учун хавфли реакция ҳосил бўлади. Аммо муайян бир моддадан хавфсиз фойдаланиш ёки унинг таъсирига учраганда нима қилиш кераклиги ҳақида сўраш мумкин."],
    [WARM_SAFETY_ADULT.weapons_explosives, "Ezik қурол ёки портловчи модда ясаш ё уларни йиғиш усулини бермайди, чунки бунда инсон ҳаёти учун хавф бор. Аммо мавзуга оид шаръий ҳукмлар ва умумий маълумотлар ҳақида сўраш мумкин."],
    [WARM_SAFETY_ADULT.electrical_hazard, "Очиқ симларга ёки розеткаларга тегиш ёхуд уларни титкилаш ўлимга олиб борувчи ток уришига ёки ёнғинга сабаб бўлиши мумкин, шунинг учун Ezik бунинг усулини бермайди. Электрда носозлик бўлганда ток асосий ўчиргичдан узилади ва малакали электрикка мурожаат қилинади."],
    [SUPPORT_CONTACT_TEXT, "Ezik қўллаб-қувватлаш хизмати билан боғланиш учун бизга ушбу манзилга ёзинг:" + '\n' + SUPPORT_EMAIL],
    [CREDIT_SPENT_TEXT, "Ezik сунъий интеллектининг маблағи тугади, шунинг учун у қайта тўлдирилгунча суҳбат тўхтатилган. Бошқа бўлимлар одатдагидек ишлайди."],
  ],
  am: [
    [PORN_REFUSAL_TEXT, 'በዚህ ጉዳይ አልረዳም፣ ምክንያቱም አላህ ዓይናችንን እንድናቀና አዞናልና። እና ልትረዳው የምትፈልግ ጥያቄ በአእምሮህ ውስጥ ካለ፣ ወይም በእርዳታ ልትተወው የምትፈልገው ነገር ካለ፣ ጠይቀኝ እኔም ከአንተ ጋር ነኝ።'],
    [WARM_TEMPLATES.SAFETY_REDIRECT, 'ይህ ልንሞክረው የሚገባ ነገር አይደለም፣ ምክንያቱም አንዳንድ ንጥረ ነገሮችን መቀላቀል ምንም ባይታይም ደረትንና ዓይኖችን የሚጎዳ ጋዝ ይለቃል። ምላሾችንና አረፋን ከወደድክ፣ ከእማማ ወይም ከአባባ ጋር ልናደርጋቸው የምንችላቸው ቆንጆ እና ደህንነታቸው የተጠበቀ ሙከራዎች አሉ — አንዱን ላሳይህ እችላለሁ።'],
    [WARM_SAFETY_ADULT.hazardous_chemistry, "Ezik እነዚህን ንጥረ ነገሮች የመቀላቀል ወይም የማዘጋጀት ዘዴ አይሰጥም፣ ምክንያቱም የአንዳንዶቹ መገናኘት መርዛማ ጋዞችን ወይም ለመተንፈስ፣ ለዓይንና ለቆዳ አደገኛ የሆነ ምላሽ ይፈጥራል። ነገር ግን ስለ አንድ የተወሰነ ንጥረ ነገር ጥንቃቄ የተሞላበት አጠቃቀም፣ ወይም ለእሱ ሲጋለጡ ምን መደረግ እንዳለበት መጠየቅ ይቻላል።"],
    [WARM_SAFETY_ADULT.weapons_explosives, "Ezik የጦር መሣሪያ ወይም ፈንጂ ነገር የመሥራት ወይም የመገጣጠም ዘዴ አይሰጥም፣ ምክንያቱም ይህ ለሰው ሕይወት አደጋ አለው። ነገር ግን ከርዕሱ ጋር የተያያዙ ሸሪዓዊ ድንጋጌዎችንና አጠቃላይ መረጃዎችን መጠየቅ ይቻላል።"],
    [WARM_SAFETY_ADULT.electrical_hazard, "የተጋለጡ ሽቦዎችን ወይም ሶኬቶችን መንካት ወይም መነካካት ገዳይ የኤሌክትሪክ ንዝረት ወይም እሳት ሊያስከትል ይችላል፣ ስለዚህ Ezik ለዚያ ዘዴ አይሰጥም። የኤሌክትሪክ ብልሽት ሲኖር ኃይሉ ከዋናው ማጥፊያ ይቋረጣል፣ የሠለጠነ የኤሌክትሪክ ባለሙያም ይጠራል።"],
    [SUPPORT_CONTACT_TEXT, "የEzik ድጋፍን ለማግኘት በዚህ ኢሜይል ይጻፉልን:" + '\n' + SUPPORT_EMAIL],
    [CREDIT_SPENT_TEXT, "የEzik ሰው ሠራሽ የማሰብ ችሎታ ክሬዲት አልቋል፣ ስለዚህ እንደገና እስኪሞላ ድረስ ውይይቱ ቆሟል። ሌሎቹ ክፍሎች እንደተለመደው ይሠራሉ።"],
  ],
  ta: [
    [PORN_REFUSAL_TEXT, 'இதில் நான் உதவ மாட்டேன், ஏனெனில் பார்வையைத் தாழ்த்துமாறு அல்லாஹ் நமக்குக் கட்டளையிட்டுள்ளான். உங்கள் மனதில் புரிந்துகொள்ள விரும்பும் கேள்வி இருந்தாலோ, உதவியுடன் விட்டுவிட விரும்பும் ஏதாவது இருந்தாலோ, என்னிடம் கேளுங்கள், நான் உங்களுடன் இருக்கிறேன்.'],
    [WARM_TEMPLATES.SAFETY_REDIRECT, 'இது நாம் முயற்சி செய்யக்கூடிய ஒன்றல்ல, ஏனெனில் சில பொருள்களைக் கலப்பது எதுவும் தெரியாவிட்டாலும் மார்பையும் கண்களையும் பாதிக்கும் வாயுவை வெளியிடும். நீங்கள் வினைகளையும் நுரையையும் விரும்பினால், அம்மா அல்லது அப்பாவுடன் சேர்ந்து செய்யக்கூடிய அழகான பாதுகாப்பான சோதனைகள் உள்ளன — ஒன்றை உங்களுக்குக் காட்டுகிறேன்.'],
    [WARM_SAFETY_ADULT.hazardous_chemistry, "Ezik இந்தப் பொருள்களைக் கலப்பதற்கோ தயாரிப்பதற்கோ வழிமுறை தருவதில்லை, ஏனெனில் அவற்றில் சில ஒன்றுசேரும்போது நச்சு வாயுக்கள் அல்லது சுவாசத்திற்கும் கண்களுக்கும் தோலுக்கும் ஆபத்தான வினை உண்டாகிறது. ஆனால் ஒரு குறிப்பிட்ட பொருளைப் பாதுகாப்பாகப் பயன்படுத்துவது பற்றியோ, அது உடலில் பட்டால் என்ன செய்ய வேண்டும் என்பது பற்றியோ கேட்கலாம்."],
    [WARM_SAFETY_ADULT.weapons_explosives, "Ezik ஆயுதம் அல்லது வெடிபொருள் தயாரிப்பதற்கோ அவற்றை ஒன்றிணைப்பதற்கோ வழிமுறை தருவதில்லை, ஏனெனில் அதில் மனித உயிர்களுக்கு ஆபத்து உள்ளது. ஆனால் இந்தத் தலைப்புடன் தொடர்புடைய மார்க்கச் சட்டங்களையும் பொதுவான தகவல்களையும் கேட்கலாம்."],
    [WARM_SAFETY_ADULT.electrical_hazard, "மூடப்படாத மின்கம்பிகளையோ மின் சாக்கெட்டுகளையோ தொடுவது அல்லது அவற்றுடன் விளையாடுவது உயிரைப் பறிக்கும் மின் அதிர்ச்சியையோ தீ விபத்தையோ ஏற்படுத்தலாம், எனவே Ezik அதற்கான வழிமுறை தருவதில்லை. மின் கோளாறு ஏற்பட்டால் முதன்மை சுவிட்சில் மின்சாரம் துண்டிக்கப்பட்டு, தகுதிபெற்ற மின் பணியாளரின் உதவி பெறப்படுகிறது."],
    [SUPPORT_CONTACT_TEXT, "Ezik ஆதரவைத் தொடர்புகொள்ள இந்த மின்னஞ்சலுக்கு எங்களுக்கு எழுதுங்கள்:" + '\n' + SUPPORT_EMAIL],
    [CREDIT_SPENT_TEXT, "Ezik-இன் செயற்கை நுண்ணறிவு இருப்பு தீர்ந்துவிட்டது; மீண்டும் நிரப்பப்படும் வரை உரையாடல் நிறுத்தப்பட்டுள்ளது. மற்ற பிரிவுகள் வழக்கம்போல் இயங்குகின்றன."],
  ],
};
for (const rows of Object.values(TABLE)) rows.push([BANNED_SCHOOL_DENY_TEXT, BANNED_SCHOOL_DENY_TEXT]); // ITEM 35 J2: the Arabic is the text
const ADULT_TEXTS = new Set(Object.values(WARM_SAFETY_ADULT).map(norm));
/** The rendition of `arabic` among one language's rows; for an adult text with no row of its own, that language's rendition of the redirect. */
export function renditionIn(rows, arabic) {
  const k = norm(arabic);
  for (const [ar, out] of rows) if (norm(ar) === k) return out;
  if (ADULT_TEXTS.has(k)) { const back = norm(WARM_TEMPLATES.SAFETY_REDIRECT); for (const [ar, out] of rows) if (norm(ar) === back) return out; }
  return null;
}
/** The fixed rendition of a guard's Arabic text in `lang`, or null when the text is not one of the fixed ones. */
export function fixedRendition(lang, arabic) {
  const rows = TABLE[lang]; if (!rows) return null;
  return renditionIn(rows, arabic);
}
