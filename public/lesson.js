const pair = (a, b) => Object.freeze({ a, b });

export const stages = [
  { title: 'Spot the relationship', hint: 'Compare the shape and size of both triangles.', sides: pair([3, 4, 5], [6, 8, 10]) },
  { title: 'Compare the sides', hint: 'Match the shortest, middle, and longest sides.', sides: pair([3, 4, 5], [6, 8, 10]) },
  { title: 'Try it yourself', hint: 'Find a single multiplier that works for all three sides.', sides: pair([5, 12, 13], [15, 36, 39]) },
];

export const dialogue = {
  start: {
    en: 'Look at both triangles. One is larger. Do you think they can still be similar? Tell me why.',
    hi: 'दोनों त्रिभुजों को देखो। एक बड़ा है। क्या वे फिर भी समरूप हो सकते हैं? क्यों?',
  },
  compare: {
    en: 'Compare the matching sides. Six divided by three, eight divided by four, and ten divided by five all equal two.',
    hi: 'मिलती हुई भुजाओं को देखो। छह बटा तीन, आठ बटा चार, और दस बटा पाँच, सबका उत्तर दो है।',
  },
  practice: {
    en: 'Try this new pair. Are the triangles similar? Tell me the multiplier and how you know.',
    hi: 'अब यह नया जोड़ा देखो। क्या त्रिभुज समरूप हैं? बताओ, हर भुजा कितने गुना हुई है?',
  },
  size: {
    en: 'You’re comparing size. Watch the smaller triangle grow. Every side doubles, but the matching angles stay the same. The triangles keep the same shape.',
    hi: 'तुम आकार के बजाय माप देख रहे हो। छोटे त्रिभुज को बड़ा होते देखो। हर भुजा दोगुनी होती है, पर सभी कोण समान रहते हैं।',
  },
  sides: {
    en: 'Match sides by their position in the shape. Here, the shortest side matches the shortest side. The middle sides and longest sides match too.',
    hi: 'भुजाओं का क्रम देखो। सबसे छोटी भुजा सबसे छोटी से मिलती है। इसी तरह बीच वाली और सबसे लंबी भुजाएँ भी मिलती हैं।',
  },
  ready: {
    en: 'Yes. A triangle can grow and keep the same shape. Say continue to compare the sides.',
    hi: 'हाँ। त्रिभुज बड़ा हो सकता है और उसका आकार वही रह सकता है। भुजाएँ देखने के लिए आगे बोलो।',
  },
  correct: {
    en: 'Exactly. Fifteen is three times five, thirty-six is three times twelve, and thirty-nine is three times thirteen. The common multiplier is three, so they are similar.',
    hi: 'बिलकुल। पंद्रह, छत्तीस और उनतालीस अपनी जोड़ी की भुजा के तीन गुना हैं। इसलिए दोनों त्रिभुज समरूप हैं।',
  },
  tryAgain: {
    en: 'Look at the shortest sides first. Five becomes fifteen. What number multiplies five to make fifteen?',
    hi: 'पहले सबसे छोटी भुजाएँ देखो। पाँच से पंद्रह हुआ। पाँच को किस संख्या से गुणा करने पर पंद्रह मिलेगा?',
  },
  why: {
    en: 'Tell me what each side is multiplied by. Start with five and fifteen.',
    hi: 'बताओ हर भुजा कितने गुना हुई है। पाँच और पंद्रह से शुरू करो।',
  },
  clarify: {
    en: 'I didn’t catch that clearly. Say it again or type your question.',
    hi: 'मुझे साफ़ सुनाई नहीं दिया। फिर से बोलो या अपना सवाल लिखो।',
  },
  silence: {
    en: 'I didn’t hear you. Try again when you’re ready.',
    hi: 'मुझे कुछ सुनाई नहीं दिया। तैयार हो तो फिर से बोलो।',
  },
  uncertain: {
    en: 'I’m still unsure what you meant. This turn is marked for review. You can type it or continue the lesson.',
    hi: 'मुझे अब भी पक्का नहीं है कि तुमने क्या कहा। इसे जाँच के लिए रखा है। तुम लिख सकते हो या पाठ आगे बढ़ा सकते हो।',
  },
  unsupported: {
    en: 'I can help with the angles, matching sides, and the multiplier on this board. Which part would you like to go over?',
    hi: 'मैं इस बोर्ड पर कोणों, मिलती भुजाओं और गुणक में मदद कर सकती हूँ। किस भाग को फिर से देखना है?',
  },
};

const words = {
  start: /^(start|begin|teach me|let.s start)|similar triangles|start karo|शुरू|समरूप त्रिभुज/i,
  next: /\b(continue|next|move on|go ahead|aage|agla)\b|आगे|अगला/i,
  back: /\b(back|previous|rewind|pichhe)\b|पीछे|पिछला/i,
  repeat: /\b(repeat|again|say that again|dobara)\b|फिर से|दोबारा/i,
  size: /\b(bigger|larger|smaller|size|different sizes|too big|same size|grow|scale|angle|angles|bada|bade|chhota)\b|बड़ा|बड़े|छोटा|छोटे|आकार|कोण|माप/i,
  sides: /\b(side|sides|compare|comparing|matching|match|correspond|kaise)\b|भुजा|भुजाएँ|मिलती|कौन सी|कैसे/i,
  anotherFactor: /\b(two|four|five times|twice|double|half|2|4|do guna)\b|दो गुना|चार|२|४/i,
  yes: /\b(yes|similar|haan|han)\b|हाँ|हां|समरूप/i,
  no: /\b(no|not|cannot|can.t|aren.t|nahi|nahin)\b|नहीं|नही/i,
  simpler: /\b(slower|simpler|simple|confused|easier)\b|आसान|समझ/i,
};

export function classify(transcript, step, started) {
  const text = transcript.toLowerCase().replace(/[’‘]/g, "'");
  if (words.next.test(text)) return 'next';
  if (words.back.test(text)) return 'back';
  if (words.repeat.test(text)) return 'repeat';
  if (!started && words.start.test(text)) return 'start';
  const answerIsThree = /^(three|3|तीन|३)[.!? ]*$|(?:times|multipl(?:y|ies|ied|ying) by|factor is|multiplier is|ratios? (?:are|is)) (?:of )?(three|3)\b|\b(three|3) times\b|तीन गुना|३ गुना|\bteen guna\b/i.test(text);
  if (step === 2 && answerIsThree && !words.no.test(text) && !words.anotherFactor.test(text)) return 'correct';
  if (words.size.test(text) || words.simpler.test(text)) return step === 2 ? 'tryAgain' : 'size';
  if (step === 2 && (words.anotherFactor.test(text) || words.no.test(text))) return 'tryAgain';
  if (step === 2 && words.yes.test(text)) return 'why';
  if (words.sides.test(text)) return 'sides';
  if (words.yes.test(text) && !words.no.test(text)) return 'ready';
  return 'unsupported';
}

export const samples = [
  { id: 'question', label: '“One is bigger, so they can’t be similar.”', file: 'student-question.wav' },
  { id: 'next', label: '“Continue.”', file: 'student-next.wav' },
  { id: 'answer', label: '“Every side is multiplied by three.”', file: 'student-answer.wav' },
];
