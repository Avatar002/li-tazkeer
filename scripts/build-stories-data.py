#!/usr/bin/env python3
"""Builds resources/data/encyclopedia/{prophets,sahaba,scholars}.json.

Prophet stories are concise summaries of what the Quran itself states; every entry lists its Quran references and this
script VERIFIES that each reference exists in resources/data/quran.json and that the prophet's name occurs in the cited
verses of the bundled English translation. Sahaba and scholar entries contain only widely established biographical facts.
Run after build-quran-data.py:  python3 scripts/build-stories-data.py"""
import json, os, re, sys

ROOT = os.path.join(os.path.dirname(__file__), '..', 'resources', 'data')
quran = json.load(open(os.path.join(ROOT, 'quran.json'), encoding='utf8'))
en_text = {(e['surah'], e['ayah']): e['text'] for e in json.load(open(os.path.join(ROOT, 'translations', 'en-sahih-international.json'), encoding='utf8'))['entries']}
valid = {(a['surah'], a['ayah']) for a in quran['ayahs']}

def expand(ref):
    m = re.fullmatch(r'(\d+):(\d+)(?:-(\d+))?', ref)
    assert m, ref
    s, a, b = int(m[1]), int(m[2]), int(m[3] or m[2])
    out = [(s, i) for i in range(a, b + 1)]
    assert all(v in valid for v in out), f'bad reference {ref}'
    return out

# (id, name_ar, name_en, name_pattern_in_translation, refs, summary_ar, body_ar, summary_en, body_en)
PROPHETS = [
 ('adam', 'آدم عليه السلام', 'Adam (peace be upon him)', r'Adam', ['2:30-39', '7:11-25', '20:115-122'],
  'أبو البشر، خلقه الله من طين وأسجد له الملائكة وعلّمه الأسماء.',
  'أخبر الله الملائكة أنه جاعل في الأرض خليفة، فخلق آدم وعلّمه الأسماء كلها، وأمر الملائكة بالسجود له فسجدوا إلا إبليس استكبر وعصى. أسكن الله آدم وزوجه الجنة ونهاهما عن الاقتراب من شجرة معينة، فوسوس لهما الشيطان فأكلا منها. ثم تاب آدم وتلقّى من ربه كلمات فتاب الله عليه، وأهبطه إلى الأرض ووعده بالهداية لمن اتبعها.',
  'The father of humankind, created from clay, honoured by the angels’ prostration, and taught the names of all things.',
  'Allah told the angels He would place a successor on earth, created Adam, taught him the names, and commanded the angels to prostrate to him. All did except Iblis, who was arrogant. Adam and his wife were placed in Paradise and told not to approach one tree; Satan whispered to them and they ate from it. Adam received words from his Lord and repented, Allah accepted his repentance, sent him down to earth, and promised guidance to those who follow it.'),
 ('idris', 'إدريس عليه السلام', 'Idris (peace be upon him)', r'Idrees', ['19:56-57', '21:85-86'],
  'نبي صدّيق صابر رفعه الله مكانًا عليًّا.',
  'وصفه القرآن بأنه كان صدّيقًا نبيًّا، وأن الله رفعه مكانًا عليًّا، وعدّه في الصابرين الذين أدخلهم الله في رحمته وشهد لهم بالصلاح. ولم يذكر القرآن تفاصيل أخرى عن قصته، فنقتصر على ما ورد فيه.',
  'A truthful, patient prophet whom Allah raised to a high station.',
  'The Quran describes Idris as truthful and a prophet whom Allah raised to a high station, and counts him among the patient whom Allah admitted into His mercy and described as righteous. The Quran gives no further details of his story, so we limit ourselves to what it states.'),
 ('nuh', 'نوح عليه السلام', 'Nuh / Noah (peace be upon him)', r'Noah', ['11:25-48', '71:1-28', '29:14'],
  'أول الرسل إلى أهل الأرض، دعا قومه ألف سنة إلا خمسين عامًا ونجّاه الله بالسفينة.',
  'لبث نوح في قومه ألف سنة إلا خمسين عامًا يدعوهم ليلًا ونهارًا إلى عبادة الله وحده، فسخروا منه واتبعه قليل منهم. أمره الله أن يصنع السفينة، ثم جاء الطوفان فحمل فيها المؤمنين وأزواجًا من كل نوع، وغرق ابنه الذي أبى الركوب معه. واستوت السفينة على الجودي، وأُهلك الكافرون.',
  'He called his people for 950 years and was saved with the believers in the Ark when the flood came.',
  'Noah remained among his people a thousand years minus fifty, calling them night and day to worship Allah alone. They mocked him and only a few followed. Allah commanded him to build the Ark; when the flood came it carried the believers and pairs of every kind, while his disobedient son refused to board and drowned. The Ark settled on al-Judi and the disbelievers were destroyed.'),
 ('hud', 'هود عليه السلام', 'Hud (peace be upon him)', r'Hud', ['7:65-72', '11:50-60', '46:21-25'],
  'نبي قوم عاد، أهلكهم الله بريح صرصر عاتية بعد أن كذّبوه.',
  'أرسل الله هودًا إلى قوم عاد أصحاب القوة والبنيان، فدعاهم إلى عبادة الله وحده وشكر نعمه واستغفاره، فكذّبوه وتحدّوه أن يأتيهم بالعذاب. فأرسل الله عليهم ريحًا صرصرًا عاتية، ونجّى هودًا والذين آمنوا معه برحمته.',
  'Prophet to the people of ‘Ad, who were destroyed by a furious wind after they rejected him.',
  'Allah sent Hud to ‘Ad, a people of great strength and buildings, calling them to worship Allah alone, thank Him and seek forgiveness. They denied him and challenged him to bring the punishment. Allah sent upon them a violent, furious wind and saved Hud and the believers with him by His mercy.'),
 ('salih', 'صالح عليه السلام', 'Salih (peace be upon him)', r'Salih', ['7:73-79', '11:61-68', '26:141-158'],
  'نبي ثمود، جاءهم بناقة الله آية فعقروها فأخذتهم الصيحة.',
  'أرسل الله صالحًا إلى ثمود الذين نحتوا الجبال بيوتًا، فدعاهم إلى التوحيد، وجاءهم بناقة آية من الله لها شِرب ولهم شِرب يوم معلوم، وحذّرهم من أن يمسّوها بسوء. فعقروها وتحدّوه، فأخذتهم الصيحة فأصبحوا في ديارهم جاثمين، ونجّى الله صالحًا ومن آمن معه.',
  'Prophet to Thamud, who hamstrung the she-camel given as a sign and were seized by a mighty blast.',
  'Allah sent Salih to Thamud, who carved homes out of the mountains. He called them to Allah alone and brought a she-camel as a sign, with a day to drink for her and a day for them, warning them not to harm her. They hamstrung her and defied him, so the blast seized them and by morning they lay lifeless in their homes; Allah saved Salih and the believers.'),
 ('ibrahim', 'إبراهيم عليه السلام', 'Ibrahim / Abraham (peace be upon him)', r'Abraham', ['2:124-131', '6:74-83', '21:51-70', '37:99-113'],
  'خليل الله وأبو الأنبياء، حطّم الأصنام وابتُلي بذبح ابنه وبنى الكعبة مع ابنه إسماعيل.',
  'نشأ إبراهيم بين قوم يعبدون الأصنام، فتأمّل في الكوكب والقمر والشمس حتى اهتدى إلى أن الله وحده هو الخالق، وناظر أباه وقومه. كسر أصنامهم فألقوه في النار، فقال الله: يا نار كوني بردًا وسلامًا على إبراهيم. ثم ابتلاه الله بذبح ابنه فاستسلما لأمر الله، وفداه الله بذبح عظيم. ورفع مع إسماعيل قواعد البيت ودعا ربه أن يجعل البلد آمنًا ويبعث فيهم رسولًا منهم.',
  'The Friend of Allah, who broke his people’s idols, was tested with the sacrifice of his son, and raised the Ka‘bah with Ishmael.',
  'Raised among idol-worshippers, Abraham reflected on the star, the moon and the sun until he was certain that only Allah is the Creator, and he argued with his father and people. He broke their idols and they threw him into the fire, but Allah said, “O fire, be coolness and safety upon Abraham.” Later he was tested with the sacrifice of his son; both submitted, and Allah ransomed the boy with a great sacrifice. With Ishmael he raised the foundations of the House and prayed for a safe land and a messenger from among them.'),
 ('lut', 'لوط عليه السلام', 'Lut / Lot (peace be upon him)', r'Lot', ['7:80-84', '11:77-83', '26:160-175'],
  'نبي أرسله الله إلى قومٍ ارتكبوا فاحشة لم يسبقهم بها أحد فأهلكهم الله.',
  'أنكر لوط على قومه الفاحشة التي لم يسبقهم بها أحد من العالمين، فأصرّوا على عملهم وهدّدوه بالإخراج. جاءته الملائكة ضيوفًا وبشّروه بنجاته وأهله إلا امرأته كانت من الغابرين، فأمطر الله على القوم حجارة من سجّيل وجعل عالي القرية سافلها.',
  'Sent to a people who committed an unprecedented immorality; they were destroyed and he and his family were saved, except his wife.',
  'Lot rebuked his people for an immorality no one in the world had committed before them. They persisted and threatened to expel him. Angels came to him as guests and gave the news of salvation for him and his family, except his wife who was among those who stayed behind. Allah rained upon the people stones of baked clay and turned the town upside down.'),
 ('ismail', 'إسماعيل عليه السلام', 'Ismail / Ishmael (peace be upon him)', r'Ishmael', ['19:54-55', '37:100-111', '2:125-129'],
  'نبي صادق الوعد، ابن إبراهيم الذي بنى معه الكعبة.',
  'وصفه القرآن بأنه كان صادق الوعد وكان رسولًا نبيًّا، يأمر أهله بالصلاة والزكاة وكان عند ربه مرضيًّا. بشّر الله إبراهيم بغلام حليم، فلما بلغ معه السعي قال له إبراهيم إني أرى في المنام أني أذبحك، فقال: يا أبت افعل ما تؤمر ستجدني إن شاء الله من الصابرين. وشارك أباه في رفع قواعد البيت.',
  'A messenger true to his promise, who with his father raised the foundations of the Ka‘bah.',
  'The Quran describes Ishmael as true to his promise, a messenger and prophet who enjoined prayer and zakat on his family and was pleasing to his Lord. Abraham was given news of a forbearing boy; when he reached the age of working with him, Abraham said he saw in a dream that he was sacrificing him, and the son replied, “Do as you are commanded; you will find me, if Allah wills, among the steadfast.” Together they raised the foundations of the House.'),
 ('ishaq', 'إسحاق عليه السلام', 'Ishaq / Isaac (peace be upon him)', r'Isaac', ['37:112-113', '11:69-71', '19:49'],
  'نبي من الصالحين بشّرت به الملائكة إبراهيم وسارة، ومن نسله يعقوب.',
  'جاءت الملائكة إبراهيم بالبشرى، وامرأته قائمة فضحكت، فبشّروها بإسحاق ومن وراء إسحاق يعقوب. وقال الله: وبشّرناه بإسحاق نبيًّا من الصالحين، وبارك عليه وعلى ذريته.',
  'A righteous prophet, announced by the angels to Abraham and his wife; Jacob was among his descendants.',
  'The messenger-angels brought good news to Abraham, and his wife, standing by, laughed; they gave her news of Isaac and, after Isaac, of Jacob. Allah said: “We gave him good news of Isaac, a prophet from among the righteous,” and blessed him and his descendants.'),
 ('yaqub', 'يعقوب عليه السلام', 'Yaqub / Jacob (peace be upon him)', r'Jacob', ['12:4-6', '12:84-87', '2:132-133'],
  'نبي صابر، أوصى بنيه بالتوحيد وصبر على فقد يوسف.',
  'أوصى يعقوب بنيه عند وفاته بعبادة الله وحده، وقال لهم: ما تعبدون من بعدي؟ فقالوا: نعبد إلهك وإله آبائك إبراهيم وإسماعيل وإسحاق. وحين فقد ابنه يوسف ثم أخاه، صبر صبرًا جميلًا وقال: إنما أشكو بثّي وحزني إلى الله، وأمر بنيه أن يتحسّسوا من يوسف وأخيه ولا ييأسوا من روح الله.',
  'A patient prophet who urged his sons to worship Allah alone and bore the loss of Joseph with beautiful patience.',
  'Near his death, Jacob asked his sons what they would worship after him, and they answered that they would worship his God and the God of his fathers Abraham, Ishmael and Isaac. When he lost Joseph and then his brother, he bore it with beautiful patience, saying, “I only complain of my suffering and grief to Allah,” and told his sons to go and seek news of Joseph and not to despair of Allah’s mercy.'),
 ('yusuf', 'يوسف عليه السلام', 'Yusuf / Joseph (peace be upon him)', r'Joseph', ['12:4-6', '12:15-22', '12:23-35', '12:54-57', '12:99-101'],
  'نبي كريم ابتُلي بكيد إخوته وبالسجن، ثم مكّن الله له في مصر. قصته «أحسن القصص».',
  'رأى يوسف في صغره أحد عشر كوكبًا والشمس والقمر ساجدين له، فحسده إخوته وألقوه في الجب، فالتقطته سيارة وبيع في مصر. راودته امرأة العزيز عن نفسه فاستعصم وقال: معاذ الله، ثم سُجن ظلمًا ولبث فيه سنين. فسّر رؤيا الملك، فجعله على خزائن الأرض فحفظ البلاد في سني القحط. وجمع الله شمله بأبيه وإخوته، وتحققت رؤياه، فدعا ربه: توفّني مسلمًا وألحقني بالصالحين.',
  'A noble prophet tested by his brothers’ plot and by prison, then given authority in Egypt — “the best of stories”.',
  'As a boy Joseph dreamt of eleven stars, the sun and the moon prostrating to him. His brothers, envious, threw him into a well; a caravan picked him up and he was sold in Egypt. When the governor’s wife tried to seduce him he refused — “Allah forbid” — and was wrongfully imprisoned for years. He interpreted the king’s dream and was entrusted with the storehouses, saving the land in the years of famine. Allah reunited him with his father and brothers and his dream came true; he prayed, “Take me in Islam as a Muslim and join me with the righteous.”'),
 ('ayyub', 'أيوب عليه السلام', 'Ayyub / Job (peace be upon him)', r'Job', ['21:83-84', '38:41-44'],
  'مثال الصبر على البلاء، شفاه الله وردّ عليه أهله.',
  'نادى أيوب ربه: أني مسّني الضر وأنت أرحم الراحمين، فاستجاب الله له وكشف ما به من ضر، وآتاه أهله ومثلهم معهم رحمةً منه وذكرى للعابدين. قال الله عنه: إنا وجدناه صابرًا نِعم العبد إنه أوّاب.',
  'The example of patience in affliction; Allah healed him and restored his family.',
  'Job called upon his Lord: “Adversity has touched me, and You are the Most Merciful of the merciful.” Allah answered, removed his affliction, and gave him his family and the like thereof with them as mercy and a reminder for the worshippers. Allah said of him: “Indeed, We found him patient, an excellent servant; indeed, he was one repeatedly turning back to Allah.”'),
 ('shuayb', 'شعيب عليه السلام', 'Shu‘ayb (peace be upon him)', r"Shu.?ayb", ['7:85-93', '11:84-95', '26:176-191'],
  'نبي أهل مدين، دعاهم إلى التوحيد وإلى إيفاء الكيل والميزان.',
  'أرسل الله شعيبًا إلى أهل مدين، فأمرهم بعبادة الله وأن يوفوا الكيل والميزان ولا يبخسوا الناس أشياءهم ولا يفسدوا في الأرض. فكذّبوه وهدّدوه بالإخراج، فأخذتهم الرجفة فأصبحوا في دارهم جاثمين، ونجّى الله شعيبًا والذين آمنوا معه.',
  'Prophet to Madyan, who commanded honest weights and measures and was rejected by his people.',
  'Allah sent Shu‘ayb to the people of Madyan, telling them to worship Allah, give full measure and weight, not cheat people of their due, and not spread corruption on earth. They denied him and threatened to expel him; the earthquake seized them and they lay lifeless in their homes, while Allah saved Shu‘ayb and the believers.'),
 ('musa', 'موسى عليه السلام', 'Musa / Moses (peace be upon him)', r'Moses', ['28:3-35', '20:9-48', '7:103-141'],
  'كليم الله، نجّى الله به بني إسرائيل من فرعون وأنزل عليه التوراة.',
  'وُلد موسى في زمن أمر فيه فرعون بقتل أبناء بني إسرائيل، فألهمت الله أمَّه أن تلقيه في اليم، فالتقطه آل فرعون وربّي في قصره. بعد أن قتل رجلًا خطأً فرّ إلى مدين، ثم عاد فكلّمه الله عند الطور وكلّفه بدعوة فرعون ومعه أخوه هارون. أيّده الله بآيات منها العصا واليد، وحين لحقه فرعون ضرب البحر بعصاه فانفلق فنجا هو وقومه وأُغرق فرعون وجنوده. وأنزل الله عليه التوراة.',
  'The one Allah spoke to directly; through him Allah saved the Children of Israel from Pharaoh and gave him the Torah.',
  'Moses was born when Pharaoh was killing the sons of the Children of Israel; Allah inspired his mother to cast him into the river and Pharaoh’s household took him in. After accidentally killing a man he fled to Madyan; later Allah spoke to him at the mountain and sent him, with his brother Aaron, to Pharaoh, supported by signs such as the staff and the hand. When Pharaoh pursued them, Moses struck the sea with his staff and it parted: he and his people were saved and Pharaoh and his army were drowned. Allah revealed the Torah to him.'),
 ('harun', 'هارون عليه السلام', 'Harun / Aaron (peace be upon him)', r'Aaron', ['20:29-36', '20:90-94', '19:53'],
  'أخو موسى ووزيره، سأل موسى ربه أن يشركه في أمره.',
  'دعا موسى ربه: واجعل لي وزيرًا من أهلي هارون أخي، اشدد به أزري وأشركه في أمري، فقال الله: قد أوتيتَ سؤلك يا موسى. وحين غاب موسى للميقات نصح هارون بني إسرائيل ألا يعبدوا العجل، وقال لهم: إن ربكم الرحمن فاتبعوني وأطيعوا أمري.',
  'Moses’ brother and helper, given a share in his mission at Moses’ own request.',
  'Moses prayed: “Appoint for me a minister from my family — Aaron, my brother. Increase through him my strength and let him share my task,” and Allah said, “You have been granted your request, O Moses.” When Moses was away at the appointed meeting, Aaron warned the Children of Israel against worshipping the calf: “Your Lord is the Most Merciful, so follow me and obey my order.”'),
 ('dhulkifl', 'ذو الكفل عليه السلام', 'Dhul-Kifl (peace be upon him)', r'Dhul-Kifl', ['21:85-86', '38:48'],
  'عبد صابر من الصالحين أدخله الله في رحمته.',
  'ذكره القرآن مع إسماعيل وإدريس فقال: وكلٌّ من الصابرين، وأدخلناهم في رحمتنا إنهم من الصالحين. وقال: واذكر إسماعيل واليسع وذا الكفل وكلٌّ من الأخيار. ولم يذكر القرآن تفاصيل أخرى عن قصته.',
  'A patient and righteous servant whom Allah admitted into His mercy.',
  'The Quran mentions him alongside Ishmael and Idris: “All were of the patient, and We admitted them into Our mercy; indeed, they were of the righteous,” and “Remember Ishmael, Elisha and Dhul-Kifl, and all are among the outstanding.” The Quran gives no further details of his story.'),
 ('dawud', 'داود عليه السلام', 'Dawud / David (peace be upon him)', r'David', ['38:17-26', '34:10-11', '21:78-80', '2:251'],
  'نبي وملك آتاه الله الزبور والحكمة وسخّر معه الجبال والطير.',
  'قتل داود جالوت بإذن الله وآتاه الله الملك والحكمة وعلّمه مما يشاء. وسخّر معه الجبال تسبّح والطير، وألان له الحديد ليصنع منه الدروع السابغات. وأنزل عليه الزبور، وجعله خليفة في الأرض وأمره أن يحكم بين الناس بالحق ولا يتبع الهوى.',
  'A prophet-king who received the Zabur and wisdom, with the mountains and birds joining his praise.',
  'David killed Goliath by Allah’s permission, and Allah gave him sovereignty and wisdom. He subjected the mountains and the birds to glorify with him and softened iron for him to make full coats of mail. Allah gave him the Zabur and made him a successor on earth, commanding him to judge between people with truth and not follow desire.'),
 ('sulayman', 'سليمان عليه السلام', 'Sulayman / Solomon (peace be upon him)', r'Solomon', ['27:15-44', '38:30-40', '21:81-82', '34:12-14'],
  'نبي وملك ورث داود، سخّر الله له الريح والجن وعلّمه منطق الطير.',
  'ورث سليمان داود وقال: يا أيها الناس علّمنا منطق الطير وأوتينا من كل شيء. سخّر الله له الريح تجري بأمره، والجنّ يعملون بين يديه. وحين فقد الهدهد عاد بخبر مملكة سبأ وملكتها وقومها يسجدون للشمس، فكتب إليها كتابًا ثم أسلمت مع سليمان لله رب العالمين.',
  'A prophet-king who inherited David; Allah subjected the wind and the jinn to him and taught him the speech of birds.',
  'Solomon inherited from David and said: “O people, we have been taught the language of birds and have been given from all things.” Allah subjected the wind to his command and the jinn worked before him. When the hoopoe returned from the land of Sheba with news of a queen and people prostrating to the sun, Solomon sent her a letter, and she submitted with Solomon to Allah, Lord of the worlds.'),
 ('ilyas', 'إلياس عليه السلام', 'Ilyas / Elijah (peace be upon him)', r'Elias', ['37:123-132', '6:85'],
  'رسول دعا قومه إلى ترك عبادة بعل وعبادة أحسن الخالقين.',
  'قال الله: وإن إلياس لمن المرسلين، إذ قال لقومه ألا تتقون، أتدعون بعلًا وتذرون أحسن الخالقين الله ربكم ورب آبائكم الأولين. فكذّبوه، وجعل الله له ثناءً في الآخرين: سلام على إلياسين، إنا كذلك نجزي المحسنين.',
  'A messenger who called his people away from the idol Ba‘l to worship “the best of creators”.',
  'Allah said: “And indeed, Elias was among the messengers, when he said to his people, ‘Will you not fear Allah? Do you call upon Ba‘l and leave the best of creators — Allah, your Lord and the Lord of your first forefathers?’” They denied him, and Allah left for him praise among later generations: “Peace upon Elias. Indeed, thus do We reward the doers of good.”'),
 ('alyasa', 'اليسع عليه السلام', 'Al-Yasa‘ / Elisha (peace be upon him)', r'Elisha', ['6:86', '38:48'],
  'نبي من الأخيار فضّله الله على العالمين.',
  'ذكره القرآن في عداد الأنبياء الذين هدى الله: وإسماعيل واليسع ويونس ولوطًا وكلًّا فضّلنا على العالمين. وقال: واذكر إسماعيل واليسع وذا الكفل وكلٌّ من الأخيار. ولم يفصّل القرآن قصته.',
  'A prophet among the outstanding, whom Allah favoured over the worlds.',
  'The Quran lists him among the prophets Allah guided: “Ishmael, Elisha, Jonah and Lot — and all We preferred over the worlds,” and says, “Remember Ishmael, Elisha and Dhul-Kifl, and all are among the outstanding.” The Quran does not give further details of his story.'),
 ('yunus', 'يونس عليه السلام', 'Yunus / Jonah (peace be upon him)', r'Jonah', ['37:139-148', '21:87-88', '10:98'],
  'صاحب الحوت، نادى في الظلمات فنجّاه الله وآمن قومه فمتّعهم إلى حين.',
  'ذهب يونس مغاضبًا، فركب السفينة وساهم فكان من المدحضين، فالتقمه الحوت وهو مليم. فنادى في الظلمات: أن لا إله إلا أنت سبحانك إني كنت من الظالمين، فاستجاب له الله ونجّاه من الغمّ، ونبذه بالعراء وأنبت عليه شجرة من يقطين. وأرسله إلى مئة ألف أو يزيدون فآمنوا فمتّعهم الله إلى حين.',
  'The man of the whale, who called out in the darkness and was saved; his people believed and were granted enjoyment for a time.',
  'Jonah left in anger, boarded the ship, cast lots and was among those thrown overboard, and the whale swallowed him while he was blameworthy. In the darknesses he called: “There is no deity except You; exalted are You. Indeed, I have been of the wrongdoers.” Allah answered and saved him from distress, cast him on the open shore and caused a gourd plant to grow over him. He was sent to a hundred thousand or more, who believed, and Allah let them enjoy life for a time.'),
 ('zakariyya', 'زكريا عليه السلام', 'Zakariyya / Zechariah (peace be upon him)', r'Zechariah', ['19:2-11', '3:37-41', '21:89-90'],
  'نبي كفل مريم ودعا ربه سرًّا أن يهبه ولدًا فبُشّر بيحيى.',
  'كفل زكريا مريم، وكلما دخل عليها المحراب وجد عندها رزقًا. فدعا ربه نداءً خفيًّا: ربّ لا تذرني فردًا وأنت خير الوارثين، فاستجاب الله له وبشّره بغلام اسمه يحيى لم يجعل له من قبل سميًّا، وجعل له آية ألا يكلّم الناس ثلاث ليالٍ سويًّا.',
  'A prophet who cared for Mary and prayed secretly for a child, and was given the news of Yahya.',
  'Zechariah took Mary into his care and whenever he entered the sanctuary he found provision with her. He called upon his Lord in secret: “My Lord, do not leave me alone, and You are the best of inheritors.” Allah answered and gave him good news of a boy named Yahya, whom He had not previously given that name, and made his sign that he would not speak to people for three nights.'),
 ('yahya', 'يحيى عليه السلام', 'Yahya / John (peace be upon him)', r'John', ['19:12-15', '3:39', '6:85'],
  'نبي أوتي الحكم صبيًّا، وكان برًّا بوالديه حصورًا تقيًّا.',
  'قال الله ليحيى: خذ الكتاب بقوة، وآتيناه الحكم صبيًّا، وحنانًا من لدنّا وزكاة وكان تقيًّا، وبرًّا بوالديه ولم يكن جبّارًا عصيًّا. وسلام عليه يوم وُلد ويوم يموت ويوم يُبعث حيًّا.',
  'A prophet given wisdom as a youth, devoted to his parents and God-fearing.',
  'Allah said to Yahya: “Take the Scripture with determination,” and gave him judgement as a boy, tenderness from Himself and purity; he was fearing of Allah and dutiful to his parents, not arrogant or disobedient. “Peace be upon him the day he was born, the day he dies, and the day he is raised alive.”'),
 ('isa', 'عيسى عليه السلام', 'Isa / Jesus (peace be upon him)', r'(Jesus|Messiah)', ['3:45-59', '19:16-36', '5:110-118', '4:157-159'],
  'عبد الله ورسوله وكلمته ألقاها إلى مريم، وُلد بلا أب وأيّده الله بالمعجزات.',
  'بشّرت الملائكة مريم بكلمة من الله اسمه المسيح عيسى ابن مريم، فحملت به وولدته وهو نبي من الله. وتكلّم في المهد: إني عبد الله آتاني الكتاب وجعلني نبيًّا. وأيّده الله بالبينات: يخلق من الطين كهيئة الطير فينفخ فيه فيكون طيرًا بإذن الله، ويُبرئ الأكمه والأبرص، ويُحيي الموتى بإذن الله. وأنزل عليه الإنجيل، ورفعه الله إليه ولم يقتلوه ولم يصلبوه.',
  'The servant and messenger of Allah and His word cast to Mary; born without a father and supported with clear miracles.',
  'The angels gave Mary news of a word from Allah, whose name is the Messiah, Jesus the son of Mary; she conceived and gave birth to him, a prophet. In the cradle he spoke: “Indeed, I am the servant of Allah. He has given me the Scripture and made me a prophet.” Allah supported him with clear signs: he fashioned from clay the likeness of a bird and breathed into it so it became a bird by Allah’s permission, healed the blind and the leper, and raised the dead by Allah’s permission. Allah gave him the Gospel and raised him to Himself — they neither killed him nor crucified him.'),
 ('muhammad', 'محمد ﷺ', 'Muhammad ﷺ', r'Muhammad', ['33:40', '48:29', '93:1-8', '94:1-8', '68:4', '21:107'],
  'خاتم الأنبياء والمرسلين، أرسله الله رحمة للعالمين.',
  'وُلد يتيمًا فآواه الله وهداه وأغناه، وبُعث بالقرآن وأرسله الله رحمة للعالمين. وصفه ربه بقوله: وإنك لعلى خلق عظيم، وجعله خاتم النبيين، وأثنى على أصحابه: أشدّاء على الكفار رحماء بينهم. أنزل عليه القرآن وشرح له صدره ورفع له ذكره.',
  'The seal of the prophets and messengers, sent as a mercy to all the worlds.',
  'Born an orphan, he was sheltered, guided and enriched by Allah, and sent with the Quran as a mercy to the worlds. His Lord described him: “And indeed, you are of a great moral character,” made him the seal of the prophets, and praised his companions as “firm against the disbelievers, merciful among themselves.” Allah revealed the Quran to him, expanded his breast and raised his mention.'),
]

def verify(pid, pattern, refs):
    seen = False
    for ref in refs:
        for key in expand(ref):
            if re.search(pattern, en_text[key]):
                seen = True
    return seen

failed = []
prophets = []
for i, (pid, nar, nen, pat, refs, sar, bar, sen, ben) in enumerate(PROPHETS):
    if not verify(pid, pat, refs):
        failed.append(pid)
    refline_ar = 'المراجع من القرآن الكريم: ' + ' · '.join(refs)
    refline_en = 'Quran references: ' + ' · '.join(refs)
    prophets.append({'id': pid, 'sort': i, 'meta': {},
                     'texts': {'ar': {'title': nar, 'summary': sar, 'body': f'{bar}\n\n{refline_ar}'},
                               'en': {'title': nen, 'summary': sen, 'body': f'{ben}\n\n{refline_en}'}}})
if failed:
    sys.exit(f'Name not found in cited verses for: {failed}')

# (id, ar, en, era, country_ar/en as {ar,en}, summary_ar, body_ar, summary_en, body_en)
SAHABA = [
 ('abu-bakr', 'أبو بكر الصديق رضي الله عنه', 'Abu Bakr as-Siddiq (may Allah be pleased with him)', '', '',
  'أول الخلفاء الراشدين وصاحب النبي ﷺ في الغار والهجرة.',
  'من أوائل من أسلم، وصحب النبي ﷺ في الهجرة وكان معه في الغار، وهو الذي أشار إليه القرآن بقوله: ثاني اثنين إذ هما في الغار. ولي الخلافة بعد وفاة النبي ﷺ سنتين وبضعة أشهر، فحارب الردّة وجمع القرآن في صحف بعد معركة اليمامة. توفي سنة ١٣ هـ.',
  'The first Rightly-Guided Caliph and the Prophet’s companion in the cave and the Hijrah.',
  'One of the first to accept Islam, he accompanied the Prophet ﷺ on the Hijrah and was with him in the cave — “the second of two when they were in the cave” (9:40). He became caliph after the Prophet’s death for about two years, fought the apostasy movements, and had the Quran gathered into sheets after the Battle of Yamamah. He died in 13 AH.'),
 ('umar', 'عمر بن الخطاب رضي الله عنه', 'Umar ibn al-Khattab (may Allah be pleased with him)', '', '',
  'الفاروق، ثاني الخلفاء الراشدين، اشتهر بعدله وتوسعت الدولة في عهده.',
  'أسلم في مكة فعزّ الإسلام بإسلامه، ولقّبه النبي ﷺ بالفاروق. تولى الخلافة من سنة ١٣ إلى ٢٣ هـ، وتوسعت فيها الفتوح، وأرسى نظام الدواوين، وأُرّخ بالهجرة في عهده. استُشهد سنة ٢٣ هـ طعنًا وهو يصلي الفجر.',
  'Al-Faruq, the second Rightly-Guided Caliph, known for his justice; the state expanded greatly under him.',
  'He accepted Islam in Makkah and Islam grew stronger through him; the Prophet ﷺ called him al-Faruq. He was caliph from 13 to 23 AH, a period of major conquests, organised the state registers (diwans), and the Hijri calendar was adopted in his time. He was martyred in 23 AH, stabbed while leading the dawn prayer.'),
 ('uthman', 'عثمان بن عفان رضي الله عنه', 'Uthman ibn Affan (may Allah be pleased with him)', '', '',
  'ذو النورين، ثالث الخلفاء الراشدين، جمع الأمة على مصحف واحد.',
  'عُرف بالحياء وبذل المال في سبيل الله، وتزوج ابنتي النبي ﷺ رقية ثم أم كلثوم فلُقّب بذي النورين. تولى الخلافة من ٢٣ إلى ٣٥ هـ، وأمر بنسخ المصحف في نسخ وأرسلها إلى الأمصار لتوحيد القراءة. استُشهد في داره سنة ٣٥ هـ.',
  'Dhun-Nurayn, the third Rightly-Guided Caliph, who united the community on one standard text of the Quran.',
  'Known for modesty and generous spending for Allah’s cause, he married two daughters of the Prophet ﷺ, Ruqayyah and then Umm Kulthum, hence “Dhun-Nurayn”. He was caliph from 23 to 35 AH and had copies of the Mushaf made and sent to the main cities to unify recitation. He was martyred in his home in 35 AH.'),
 ('ali', 'علي بن أبي طالب رضي الله عنه', 'Ali ibn Abi Talib (may Allah be pleased with him)', '', '',
  'ابن عم النبي ﷺ وزوج فاطمة ورابع الخلفاء الراشدين.',
  'نشأ في بيت النبي ﷺ وكان من أوائل من أسلم، وبات في فراشه ليلة الهجرة. شهد المشاهد كلها إلا تبوك، وزوّجه النبي ﷺ ابنته فاطمة رضي الله عنها. تولى الخلافة من ٣٥ إلى ٤٠ هـ، واستُشهد في الكوفة سنة ٤٠ هـ. اشتُهر بعلمه وشجاعته وقضائه.',
  'The Prophet’s cousin, husband of Fatimah, and the fourth Rightly-Guided Caliph.',
  'Raised in the Prophet’s household and among the first to accept Islam, he slept in the Prophet’s bed on the night of the Hijrah. He took part in all the major battles except Tabuk, and married the Prophet’s daughter Fatimah. He was caliph from 35 to 40 AH and was martyred in Kufa in 40 AH. He was known for knowledge, courage and judgement.'),
 ('khadija', 'خديجة بنت خويلد رضي الله عنها', 'Khadijah bint Khuwaylid (may Allah be pleased with her)', '', '',
  'أم المؤمنين، أول من آمن بالنبي ﷺ ونصرته بمالها ونفسها.',
  'كانت تاجرة ذات شرف ومال، وتزوجها النبي ﷺ قبل البعثة. كانت أول من آمن به حين نزل عليه الوحي وثبّتته، وأنفقت مالها في الدعوة. توفيت قبل الهجرة بثلاث سنوات تقريبًا، وسُمّي ذلك العام عام الحزن. ولم يتزوج النبي ﷺ عليها حتى ماتت.',
  'Mother of the Believers, the first to believe in the Prophet ﷺ, who supported him with her wealth and herself.',
  'A noble and successful merchant, she married the Prophet ﷺ before the revelation. She was the first to believe when revelation came, reassured him, and spent her wealth on the mission. She died about three years before the Hijrah — that year is called the Year of Sorrow — and the Prophet ﷺ married no one else during her lifetime.'),
 ('aisha', 'عائشة بنت أبي بكر رضي الله عنها', 'Aisha bint Abi Bakr (may Allah be pleased with her)', '', '',
  'أم المؤمنين وإحدى أكثر الصحابة رواية للحديث وأفقههنّ.',
  'تزوجها النبي ﷺ وتوفي في بيتها. روت أكثر من ألفي حديث، وكان كبار الصحابة والتابعين يسألونها في العلم والفقه، وتميّزت بحفظها واستدراكاتها العلمية. توفيت سنة ٥٨ هـ تقريبًا ودُفنت بالبقيع.',
  'Mother of the Believers and one of the most prolific narrators and learned scholars among the Companions.',
  'She married the Prophet ﷺ, who passed away in her home. She narrated over two thousand hadith, and senior Companions and Successors consulted her on knowledge and jurisprudence; she was known for her memory and scholarly corrections. She died around 58 AH and was buried in al-Baqi‘.'),
 ('bilal', 'بلال بن رباح رضي الله عنه', 'Bilal ibn Rabah (may Allah be pleased with him)', '', '',
  'أول مؤذن في الإسلام، صبر على تعذيب قريش حتى أعتقه أبو بكر.',
  'كان من أوائل من أسلم، وعذّبه أهل مكة ليرجع عن دينه فكان يقول: أحدٌ أحد. اشتراه أبو بكر الصديق وأعتقه، وصار أول مؤذن للنبي ﷺ في المدينة. شهد مع النبي ﷺ المشاهد كلها، وتوفي في الشام نحو سنة ٢٠ هـ.',
  'The first muezzin of Islam, who endured Quraysh’s torture until Abu Bakr freed him.',
  'Among the earliest Muslims, he was tortured by the Makkans to abandon his faith and kept repeating “Ahad, Ahad” (One, One). Abu Bakr bought and freed him, and he became the Prophet’s first muezzin in Madinah. He witnessed all the major events with the Prophet ﷺ and died in Syria around 20 AH.'),
 ('musab', 'مصعب بن عمير رضي الله عنه', 'Mus‘ab ibn Umayr (may Allah be pleased with him)', '', '',
  'أول سفير في الإسلام، ترك النعيم وعلّم أهل المدينة القرآن واستُشهد في أحد.',
  'نشأ في نعمة وغنى بمكة ثم أسلم وتحمّل أذى أهله وترك الترف. أرسله النبي ﷺ إلى المدينة قبل الهجرة يقرئ أهلها القرآن ويفقّههم، فأسلم على يديه خلق كثير منهم. حمل لواء المسلمين يوم أحد واستُشهد فيها سنة ٣ هـ.',
  'The first ambassador of Islam: he left a life of luxury, taught the people of Madinah the Quran, and was martyred at Uhud.',
  'Raised in comfort and wealth in Makkah, he accepted Islam, endured his family’s hostility and gave up luxury. The Prophet ﷺ sent him to Madinah before the Hijrah to teach its people the Quran and religion, and many accepted Islam through him. He carried the Muslim banner at Uhud and was martyred there in 3 AH.'),
 ('khalid', 'خالد بن الوليد رضي الله عنه', 'Khalid ibn al-Walid (may Allah be pleased with him)', '', '',
  'سيف الله المسلول، قائد عسكري لم يُهزم في معركة.',
  'أسلم في السنة الثامنة للهجرة، وسمّاه النبي ﷺ سيف الله. قاد جيش المسلمين في مؤتة بعد استشهاد القادة الثلاثة، وكان له دور بارز في حروب الردّة وفتوح العراق والشام ومنها اليرموك. توفي في حمص سنة ٢١ هـ.',
  'The “Drawn Sword of Allah”, a military commander renowned for never losing a battle.',
  'He accepted Islam in 8 AH and the Prophet ﷺ named him “the Sword of Allah”. He took command at Mu’tah after the three appointed leaders were martyred, and played a leading role in the wars against apostasy and the conquests of Iraq and Syria, including Yarmouk. He died in Homs in 21 AH.'),
 ('abu-hurayrah', 'أبو هريرة رضي الله عنه', 'Abu Hurayrah (may Allah be pleased with him)', '', '',
  'أكثر الصحابة رواية للحديث، لزم النبي ﷺ سنوات قليلة وحفظ علمًا كثيرًا.',
  'أسلم عام خيبر سنة ٧ هـ ولزم النبي ﷺ ملازمة شديدة، فحفظ من الحديث ما لم يحفظه غيره. روى أكثر من خمسة آلاف حديث، وأخذ عنه مئات من أهل العلم. توفي في المدينة نحو سنة ٥٨ هـ.',
  'The Companion who narrated the most hadith, having stayed close to the Prophet ﷺ for a few years.',
  'He accepted Islam in the year of Khaybar (7 AH) and kept constant company with the Prophet ﷺ, memorising more hadith than any other Companion. He narrated over five thousand hadith and hundreds of scholars took knowledge from him. He died in Madinah around 58 AH.'),
 ('ibn-abbas', 'عبد الله بن عباس رضي الله عنهما', 'Abdullah ibn Abbas (may Allah be pleased with him)', '', '',
  'حبر الأمة وترجمان القرآن، ابن عم النبي ﷺ.',
  'وُلد قبل الهجرة بثلاث سنين، ودعا له النبي ﷺ بالفقه في الدين وتعليم التأويل. صار من أعلم الصحابة بالتفسير حتى لُقّب بحبر الأمة وترجمان القرآن. توفي بالطائف سنة ٦٨ هـ.',
  'The “Scholar of the Ummah” and “Interpreter of the Quran”, cousin of the Prophet ﷺ.',
  'Born three years before the Hijrah, he was prayed for by the Prophet ﷺ to be given understanding of the religion and the interpretation of the Quran. He became one of the most knowledgeable Companions in tafsir, known as the “Scholar of the Ummah” and “Interpreter of the Quran”. He died in Ta’if in 68 AH.'),
 ('salman', 'سلمان الفارسي رضي الله عنه', 'Salman al-Farisi (may Allah be pleased with him)', '', '',
  'الباحث عن الحق من بلاد فارس، صاحب فكرة حفر الخندق.',
  'خرج من بلاد فارس يبحث عن الحق، وانتقل بين رهبان وبلدان حتى وصل المدينة فأسلم. أشار على المسلمين بحفر الخندق في غزوة الأحزاب. وقال النبي ﷺ: سلمان منّا أهل البيت. توفي نحو سنة ٣٥ هـ.',
  'The seeker of truth from Persia, who suggested digging the trench at the Battle of the Trench.',
  'He left Persia searching for the truth, travelled between monks and lands until he reached Madinah and accepted Islam. He advised the Muslims to dig the trench in the Battle of the Confederates. The Prophet ﷺ said, “Salman is one of us, the people of the household.” He died around 35 AH.'),
]

SCHOLARS = [
 ('abu-hanifa', 'الإمام أبو حنيفة النعمان', 'Imam Abu Hanifa an-Nu‘man', '80–150 هـ (699–767م)', '80–150 AH (699–767 CE)', 'العراق (الكوفة وبغداد)', 'Iraq (Kufa, Baghdad)',
  'إمام المذهب الحنفي، وأحد الأئمة الأربعة.', 'فقيه العراق وإمام أهل الرأي، وُلد في الكوفة وتتلمذ على حماد بن أبي سليمان. نشر علمه عبر تلاميذه ومنهم أبو يوسف ومحمد بن الحسن الشيباني، وينتسب إليه المذهب الحنفي.',
  'Founder of the Hanafi school and one of the four great imams.', 'A leading jurist of Iraq, born in Kufa, he studied under Hammad ibn Abi Sulayman. His knowledge spread through students such as Abu Yusuf and Muhammad ibn al-Hasan ash-Shaybani, and the Hanafi school is named after him.'),
 ('malik', 'الإمام مالك بن أنس', 'Imam Malik ibn Anas', '93–179 هـ (711–795م)', '93–179 AH (711–795 CE)', 'المدينة المنورة', 'Madinah, Saudi Arabia',
  'إمام دار الهجرة، صاحب «الموطأ» وإمام المذهب المالكي.', 'عاش في المدينة المنورة وأفتى فيها، وجمع في «الموطأ» الأحاديث وأقوال الصحابة وعمل أهل المدينة. انتشر المذهب المالكي في المغرب العربي والأندلس وغرب أفريقيا.',
  'Imam of the Abode of the Hijrah, author of al-Muwatta’, and founder of the Maliki school.', 'He lived and gave fatwas in Madinah, and in al-Muwatta’ gathered hadith, Companions’ sayings and the practice of the people of Madinah. The Maliki school spread through North Africa, Andalusia and West Africa.'),
 ('shafii', 'الإمام محمد بن إدريس الشافعي', 'Imam Muhammad ibn Idris ash-Shafi‘i', '150–204 هـ (767–820م)', '150–204 AH (767–820 CE)', 'فلسطين (غزة) ومصر', 'Palestine (Gaza) and Egypt',
  'إمام المذهب الشافعي وواضع علم أصول الفقه في «الرسالة».', 'وُلد في غزة وتنقل في طلب العلم بين مكة والمدينة والعراق، وأقام في مصر حيث توفي. ألّف «الرسالة» في أصول الفقه و«الأم» في الفقه، ويُنسب إليه المذهب الشافعي.',
  'Founder of the Shafi‘i school and author of ar-Risalah, the foundation of usul al-fiqh.', 'Born in Gaza, he travelled seeking knowledge between Makkah, Madinah and Iraq and settled in Egypt, where he died. He wrote ar-Risalah on the principles of jurisprudence and al-Umm on fiqh, and the Shafi‘i school is attributed to him.'),
 ('ahmad', 'الإمام أحمد بن حنبل', 'Imam Ahmad ibn Hanbal', '164–241 هـ (780–855م)', '164–241 AH (780–855 CE)', 'العراق (بغداد)', 'Iraq (Baghdad)',
  'إمام أهل السنة وصاحب «المسند» وإمام المذهب الحنبلي.', 'عاش في بغداد وجمع في «المسند» آلاف الأحاديث. ثبت في محنة القول بخلق القرآن فاشتهر بصبره. يُنسب إليه المذهب الحنبلي.',
  'Imam of Ahl as-Sunnah, compiler of al-Musnad, and founder of the Hanbali school.', 'Living in Baghdad, he compiled thousands of hadith in al-Musnad. He remained steadfast during the trial over the doctrine that the Quran was created and became famous for his patience. The Hanbali school is attributed to him.'),
 ('bukhari', 'الإمام محمد بن إسماعيل البخاري', 'Imam Muhammad ibn Isma‘il al-Bukhari', '194–256 هـ (810–870م)', '194–256 AH (810–870 CE)', 'أوزبكستان (بخارى وسمرقند)', 'Uzbekistan (Bukhara, Samarkand)',
  'صاحب «الجامع الصحيح»، أصحّ كتاب بعد القرآن عند أهل السنة.', 'وُلد في بخارى ورحل في طلب الحديث إلى الحجاز والشام ومصر والعراق. جمع «الجامع الصحيح» وانتقى أحاديثه من آلاف الروايات بشروط صارمة. توفي قرب سمرقند.',
  'Compiler of al-Jami‘ as-Sahih, regarded by Sunni Muslims as the most authentic book after the Quran.', 'Born in Bukhara, he travelled to the Hijaz, Syria, Egypt and Iraq seeking hadith, and compiled al-Jami‘ as-Sahih, selecting its narrations from a vast number of reports under strict conditions. He died near Samarkand.'),
 ('muslim', 'الإمام مسلم بن الحجاج النيسابوري', 'Imam Muslim ibn al-Hajjaj an-Naysaburi', 'نحو 204–261 هـ (نحو 821–875م)', 'c. 204–261 AH (c. 821–875 CE)', 'إيران (نيسابور)', 'Iran (Nishapur)',
  'صاحب «الصحيح»، ثاني الصحيحين.', 'وُلد في نيسابور وتتلمذ على البخاري وغيره. جمع «صحيح مسلم» وتميّز بحسن ترتيبه وسياقه للروايات، وهو قرين صحيح البخاري عند المحدّثين.',
  'Author of Sahih Muslim, the second of the two Sahihs.', 'Born in Nishapur, he studied with al-Bukhari and others. His Sahih is known for its careful arrangement and presentation of narrations, and is paired with Sahih al-Bukhari by hadith scholars.'),
 ('tabari', 'الإمام محمد بن جرير الطبري', 'Imam Muhammad ibn Jarir at-Tabari', '224–310 هـ (839–923م)', '224–310 AH (839–923 CE)', 'إيران (طبرستان) والعراق (بغداد)', 'Iran (Tabaristan) and Iraq (Baghdad)',
  'صاحب «جامع البيان» في التفسير و«تاريخ الرسل والملوك».', 'وُلد في آمل بطبرستان وأقام في بغداد. ألّف «جامع البيان عن تأويل آي القرآن» وهو من أعظم كتب التفسير بالمأثور، و«تاريخ الرسل والملوك».',
  'Author of Jami‘ al-Bayan in tafsir and the History of the Prophets and Kings.', 'Born in Amol in Tabaristan, he settled in Baghdad. He wrote Jami‘ al-Bayan, one of the greatest transmitted tafsirs, and the History of the Prophets and Kings.'),
 ('ghazali', 'الإمام أبو حامد الغزالي', 'Imam Abu Hamid al-Ghazali', '450–505 هـ (1058–1111م)', '450–505 AH (1058–1111 CE)', 'إيران (طوس)', 'Iran (Tus)',
  'صاحب «إحياء علوم الدين»، فقيه شافعي ومتكلم ومربٍّ.', 'وُلد في طوس ودرّس في المدرسة النظامية ببغداد، ثم انصرف إلى التزكية والتأليف. ألّف «إحياء علوم الدين» في العبادات والعادات والمهلكات والمنجيات، وهو من أشهر كتب التزكية.',
  'Author of Ihya’ ‘Ulum ad-Din; a Shafi‘i jurist, theologian and spiritual educator.', 'Born in Tus, he taught at the Nizamiyyah in Baghdad and later turned to self-purification and writing. His Ihya’ ‘Ulum ad-Din, on worship, daily conduct, vices and virtues, is among the best-known works of spiritual refinement.'),
 ('nawawi', 'الإمام يحيى بن شرف النووي', 'Imam Yahya ibn Sharaf an-Nawawi', '631–676 هـ (1233–1277م)', '631–676 AH (1233–1277 CE)', 'سوريا (نوى ودمشق)', 'Syria (Nawa, Damascus)',
  'صاحب «الأربعين النووية» و«رياض الصالحين»، وفقيه المذهب الشافعي.', 'وُلد في نوى بحوران ودرس في دمشق، وعاش زاهدًا متفرغًا للعلم والتأليف. ألّف «رياض الصالحين» و«الأربعين النووية» و«شرح صحيح مسلم» و«المجموع». توفي في نوى وعمره نحو ٤٥ سنة.',
  'Author of the Forty Hadith and Riyad as-Salihin; a leading Shafi‘i jurist.', 'Born in Nawa in the Hawran region and educated in Damascus, he lived an ascetic life devoted to knowledge and writing. He wrote Riyad as-Salihin, the Forty Hadith, a commentary on Sahih Muslim and al-Majmu‘. He died in Nawa at around 45 years of age.'),
 ('ibn-kathir', 'الحافظ ابن كثير', 'Al-Hafiz Ibn Kathir', 'نحو 701–774 هـ (نحو 1301–1373م)', 'c. 701–774 AH (c. 1301–1373 CE)', 'سوريا (دمشق)', 'Syria (Damascus)',
  'صاحب «تفسير القرآن العظيم» و«البداية والنهاية».', 'وُلد قرب بصرى ونشأ في دمشق وتتلمذ على ابن تيمية والمزّي. ألّف «تفسير القرآن العظيم» وهو من أشهر التفاسير بالمأثور، و«البداية والنهاية» في التاريخ.',
  'Author of Tafsir al-Qur’an al-‘Azim and al-Bidayah wa’n-Nihayah.', 'Born near Busra and raised in Damascus, he studied under Ibn Taymiyyah and al-Mizzi. He wrote Tafsir al-Qur’an al-‘Azim, one of the best-known transmitted tafsirs, and al-Bidayah wa’n-Nihayah on history.'),
 ('ibn-hajar', 'الحافظ ابن حجر العسقلاني', 'Al-Hafiz Ibn Hajar al-‘Asqalani', '773–852 هـ (1372–1449م)', '773–852 AH (1372–1449 CE)', 'مصر (القاهرة)', 'Egypt (Cairo)',
  'صاحب «فتح الباري» شرح صحيح البخاري، وأمير المؤمنين في الحديث.', 'وُلد ونشأ في القاهرة وأصله من عسقلان، وأقبل على الحديث حتى صار حافظ عصره. ألّف «فتح الباري بشرح صحيح البخاري» و«تهذيب التهذيب» و«الإصابة في تمييز الصحابة».',
  'Author of Fath al-Bari, the leading commentary on Sahih al-Bukhari.', 'Born and raised in Cairo with roots in Ascalon, he devoted himself to hadith and became the foremost hafiz of his age. He wrote Fath al-Bari, Tahdhib at-Tahdhib and al-Isabah on the Companions.'),
 ('suyuti', 'الإمام جلال الدين السيوطي', 'Imam Jalal ad-Din as-Suyuti', '849–911 هـ (1445–1505م)', '849–911 AH (1445–1505 CE)', 'مصر (القاهرة)', 'Egypt (Cairo)',
  'عالم موسوعي أكمل «تفسير الجلالين» وصاحب «الإتقان في علوم القرآن».', 'وُلد في القاهرة وبرع في التفسير والحديث والفقه واللغة والتاريخ، وأكمل تفسير الجلالين الذي بدأه جلال الدين المحلي، وألّف «الإتقان في علوم القرآن» و«الدر المنثور».',
  'Polymath who completed Tafsir al-Jalalayn and wrote al-Itqan fi ‘Ulum al-Qur’an.', 'Born in Cairo, he excelled in tafsir, hadith, fiqh, language and history. He completed Tafsir al-Jalalayn begun by Jalal ad-Din al-Mahalli and wrote al-Itqan fi ‘Ulum al-Qur’an and ad-Durr al-Manthur.'),
]

def write(category, entries, rel):
    p = os.path.join(ROOT, 'encyclopedia', rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'w', encoding='utf8') as f:
        json.dump({'category': category, 'entries': entries}, f, ensure_ascii=False, indent=1)
    print(f'{rel}: {len(entries)} entries')

write('prophets', prophets, 'prophets.json')
write('sahaba', [{'id': i, 'sort': k, 'meta': {}, 'texts': {'ar': {'title': a, 'summary': sa, 'body': ba}, 'en': {'title': e, 'summary': se, 'body': be}}}
                 for k, (i, a, e, _x, _y, sa, ba, se, be) in enumerate(SAHABA)], 'sahaba.json')
write('scholars', [{'id': i, 'sort': k, 'meta': {'era': era_ar, 'country': c_ar, 'era_en': era_en, 'country_en': c_en},
                    'texts': {'ar': {'title': a, 'summary': sa, 'body': ba}, 'en': {'title': e, 'summary': se, 'body': be}}}
                   for k, (i, a, e, era_ar, era_en, c_ar, c_en, sa, ba, se, be) in enumerate(SCHOLARS)], 'scholars.json')
print('all prophet names verified in their cited Quran verses')
