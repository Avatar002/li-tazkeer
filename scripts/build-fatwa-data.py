#!/usr/bin/env python3
"""Writes resources/data/fatwa/dar-al-ifta-egypt.json.
Every entry is a condensed paraphrase of a ruling published by (or reported from) Egypt's Dar Al-Ifta, with its fatwa number,
date and link so the reader can open the full text. Add more rulings here only after reading them at the source."""
import json, os

DA = 'https://www.dar-alifta.org/ar/fatwa/details'
F = [
 dict(id='bitcoin', category='finance-banking', verdict='haram', authority='dar-al-ifta-egypt',
  sourceRef='Dar Al-Ifta Egypt, Fatwa Secretariat — fatwa 14139 (28 Dec 2017)', sourceUrl=f'{DA}/14139/', issuedAt='2017-12-28',
  ar=('ما حكم التعامل بيعًا وشراءً في العملات الرقمية المشفّرة مثل البتكوين؟',
      'ترى أمانة الفتوى بدار الإفتاء المصرية أن تداول هذه العملات والتعامل بها بيعًا وشراءً وإجارةً وغير ذلك حرام شرعًا، لما لها من آثار سلبية على الاقتصاد، ولاختلال السوق، ولفقدان المتعامل فيها الحماية القانونية والرقابة المالية، ولما فيها من الغرر والجهالة والغش في صرفها وقيمتها، ولما تؤدي إليه من مخاطر عالية على الأفراد والدول.'),
  en=('What is the ruling on buying and selling cryptocurrencies such as Bitcoin?',
      'Egypt’s Dar Al-Ifta Fatwa Secretariat ruled that trading and dealing in these currencies — buying, selling, leasing and the like — is impermissible, because of their harmful effects on the economy and market balance, the absence of legal protection and financial oversight for those who deal in them, the uncertainty (gharar), ignorance and deception involved in their exchange rate and value, and the high risks they pose to individuals and states.')),
 dict(id='lottery', category='transactions', verdict='haram', authority='dar-al-ifta-egypt',
  sourceRef='Dar Al-Ifta Egypt — fatwa 4282 (2 Sep 1998), citing Imam Abdel Halim Mahmoud', sourceUrl=f'{DA}/14270/', issuedAt='1998-09-02',
  ar=('ما حكم شراء ورقة اليانصيب أو الاشتراك في اللوتري والقرعة التي يُدفع فيها مبلغ مقابل فرصة الفوز بجائزة كبيرة؟',
      'اليانصيب صورة منظّمة من صور الميسر (القمار) الذي حرّمه الله في قوله تعالى: «إنما الخمر والميسر والأنصاب والأزلام رجس من عمل الشيطان فاجتنبوه» (المائدة ٩٠)، إذ يدفع المشتري مبلغًا صغيرًا طمعًا في ربح كبير فإن لم يفز خسر ما دفع، والمال المكتسب منه سحت لا يحل. أما الكوبونات المرتبطة بشراء سلعة ينتفع بها المشتري ولا يخسر شيئًا ثم يُسحب عليها، فهي من باب الوعد بجائزة الذي أجازه العلماء.'),
  en=('What is the ruling on buying lottery tickets or joining draws where one pays for a chance to win a large prize?',
      'The lottery is an organised form of maysir (gambling), which Allah prohibited: “Intoxicants, gambling, idolatrous altars and divining arrows are but defilement from Satan’s work, so avoid it” (5:90). The buyer pays a small sum hoping for a large gain and loses it if he does not win, and money earned this way is unlawful. By contrast, coupons attached to the purchase of goods the buyer actually benefits from — where he loses nothing — are a promise of a prize, which scholars have permitted.')),
 dict(id='installment-resale', category='transactions', verdict='permissible-with-conditions', authority='dar-al-ifta-egypt',
  sourceRef='Dar Al-Ifta Egypt, Mufti Dr. Nazir Ayyad — fatwa 8952 (28 Apr 2026)', sourceUrl=f'{DA}/24226/', issuedAt='2026-04-28',
  ar=('ما حكم أن يشتري وسيط سلعة من معرض ثم يبيعها لمن يحتاجها بالتقسيط بسعر أعلى متفق عليه؟',
      'المعاملة جائزة ولا حرج فيها شرعًا بشرط أن يشتري الوسيط السلعة ويتملكها أولًا، ثم يبيعها للمشتري بالتقسيط بسعر زائد مقابل الأجل المعلوم، مع تحديد الأقساط والأجل والثمن وقت العقد. وهي من بيع المرابحة الجائز الذي تجوز فيه الزيادة في الثمن مقابل الأجل.'),
  en=('Is it permissible for an intermediary to buy an item from a shop and sell it to someone who needs it on instalments at a higher agreed price?',
      'It is permissible, on condition that the intermediary first buys and owns the item, then sells it to the buyer on instalments at a higher price for a known term, with the instalments, the term and the total price all fixed at the time of the contract. It is a valid murabaha sale, in which an increase in price in return for deferred payment is allowed.')),
 dict(id='game-currency', category='technology', verdict='permissible-with-conditions', authority='dar-al-ifta-egypt',
  sourceRef='Dar Al-Ifta Egypt, Mufti Dr. Shawqi Allam — fatwa 7052 (15 Jun 2022)', sourceUrl=f'{DA}/17718/', issuedAt='2022-06-15',
  ar=('ما حكم بيع وشراء العملات والحسابات داخل الألعاب الإلكترونية مقابل المال؟',
      'يجوز شرعًا بيع وشراء عملة اللعبة (الكوينز) أو المراكز التي يحرزها اللاعب، وكذلك حساب اللعبة، بشرط مراعاة الضوابط المبيّنة في الفتوى. وتنصح دار الإفتاء الآباء بمراقبة أولادهم وتوجيههم إلى الألعاب النافعة، وأن يكون اللعب في بعض الأوقات لا في جميعها، حتى لا ينشغلوا به عن واجباتهم الشرعية والحياتية أو يتأثر به تفكيرهم وصحتهم.'),
  en=('What is the ruling on buying and selling in-game currency and accounts for money?',
      'It is permissible to buy and sell in-game currency (coins) and positions a player has earned, and likewise game accounts, provided the conditions set out in the fatwa are respected. Dar Al-Ifta advises parents to supervise their children and steer them to beneficial games, in limited time rather than constantly, so that play does not distract them from their religious and everyday duties or harm their mental health.')),
 dict(id='zakat-money-conditions', category='zakat', verdict='wajib', authority='dar-al-ifta-egypt',
  sourceRef='Dar Al-Ifta Egypt, main fatwa committee (as reported by Masrawy, 11 May 2026)',
  sourceUrl='https://www.masrawy.com/islameyat/others-islamic_ppl_news/details/2026/5/11/2986464', issuedAt='2026-05-11',
  ar=('ما نصاب زكاة المال والمقدار الواجب إخراجه؟',
      'تجب الزكاة في المال إذا بلغ النصاب الشرعي، وكان مالكه خاليًا من الدَّين، وكان فائضًا عن حاجته وحاجة من يعول، ومضى عليه الحول (عام قمري كامل). والنصاب ما بلغت قيمته ٨٥ جرامًا من الذهب عيار ٢١، والمقدار الواجب ربع العشر أي ٢٫٥٪.'),
  en=('What is the nisab for zakat on money and how much is due?',
      'Zakat is due on money when it reaches the legal nisab, its owner is free of debt, it exceeds his needs and those of his dependants, and a full lunar year has passed over it. The nisab is the value of 85 grams of 21-carat gold, and the amount due is one-fortieth, i.e. 2.5%.')),
 dict(id='zakat-in-kind', category='zakat', verdict='permissible-with-conditions', authority='dar-al-ifta-egypt',
  sourceRef='Dar Al-Ifta Egypt, main fatwa committee (as reported by Masrawy, 11 May 2026)',
  sourceUrl='https://www.masrawy.com/islameyat/others-islamic_ppl_news/details/2026/5/11/2986464', issuedAt='2026-05-11',
  ar=('هل يجوز صرف جزء من الزكاة في شراء سلع غذائية وتوزيعها على الفقراء والمحتاجين؟',
      'الأصل أن تُخرج الزكاة من جنس المال المزكّى، وقد أجاز الحنفية إخراج القيمة إذا كان ذلك أنفع للفقراء. وما يفعله بعض الناس من شراء سلع غذائية بجزء من الزكاة وتوزيعها على المستحقين من الأصناف الثمانية جائز شرعًا ولا حرج فيه، على أن ينظر المزكّي إلى الأنفع للفقراء، فإن كان الأنفع المال أخرجه مالًا، وإن كان الأنفع الطعام أو الكساء فله ذلك.'),
  en=('May part of the zakat be spent on food items distributed to the poor and needy?',
      'The principle is that zakat is paid from the same kind of wealth that is being purified, but the Hanafi school permits paying its value when that benefits the poor more. What some people do — using part of their zakat to buy food that is given to eligible recipients among the eight categories — is permissible and unobjectionable, provided the payer considers what benefits the poor most: if cash is more beneficial he pays cash, and if food or clothing is, he may give that.')),
 dict(id='qurbani-installments', category='transactions', verdict='permissible-with-conditions', authority='dar-al-ifta-egypt',
  sourceRef='Dar Al-Ifta Egypt, Fatwa Secretary Sheikh Oweida Othman (as reported by El Balad)', sourceUrl='https://www.elbalad.news/6979939', issuedAt=None,
  ar=('هل يجوز شراء الأضحية بالتقسيط؟',
      'الأضحية سنة مؤكدة ونسك مستحب، والرغبة فيها أمر طيب يؤجر عليه صاحبه، لكن لا يجوز للإنسان أن يقترض وهو غير قادر أو غير متأكد من السداد. فمن كان قادرًا ومطمئنًا إلى الوفاء فلا حرج عليه في شرائها بالتقسيط ويؤجر على إحياء السنة، ومن كان مترددًا في قدرته المالية فالأولى له ألا يستدين.'),
  en=('May one buy the Eid sacrifice (udhiyah) on instalments?',
      'The sacrifice is a confirmed sunnah and a recommended act of worship, and the wish to perform it is praiseworthy, but a person may not borrow when he is unable to repay or unsure that he can. Whoever is able and confident of paying has no objection to buying it on instalments and is rewarded for reviving the sunnah, while someone unsure of his finances is better off not taking on debt.')),
]

out = {'fatwas': [{'id': f['id'], 'category': f['category'], 'verdict': f['verdict'], 'authority': f['authority'], 'sourceRef': f['sourceRef'],
                   **({'sourceUrl': f['sourceUrl']} if f.get('sourceUrl') else {}), **({'issuedAt': f['issuedAt']} if f.get('issuedAt') else {}),
                   'texts': {'ar': {'question': f['ar'][0], 'answer': f['ar'][1]}, 'en': {'question': f['en'][0], 'answer': f['en'][1]}}} for f in F]}
p = os.path.join(os.path.dirname(__file__), '..', 'resources', 'data', 'fatwa', 'dar-al-ifta-egypt.json')
os.makedirs(os.path.dirname(p), exist_ok=True)
json.dump(out, open(p, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print(len(F), 'fatwas written')
