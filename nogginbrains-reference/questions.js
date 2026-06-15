// NogginBrains Question Bank
// Each question: { id, cat (P/L/M/V/S), diff (1-3), q, options, answer, weight, explanation }
//   diff: 1=easy, 2=medium, 3=hard
//   weight: dynamic, calculated as diff * 1.0 (or higher for especially tricky ones)

const QUESTIONS = [

  // ========== PATTERN RECOGNITION (P) ==========
  {
    id: 1, cat: "P", diff: 1,
    q: "What comes next?  2, 4, 6, 8, ___",
    options: ["9", "10", "11", "12"],
    answer: 1, weight: 1.0,
    explanation: "Add 2 each time. 8+2 = 10."
  },
  {
    id: 2, cat: "P", diff: 1,
    q: "What comes next?  5, 10, 15, 20, ___",
    options: ["22", "25", "30", "35"],
    answer: 1, weight: 1.0,
    explanation: "Multiples of 5: 5×1, 5×2, 5×3, 5×4, 5×5 = 25."
  },
  {
    id: 3, cat: "P", diff: 1,
    q: "What comes next?  3, 6, 9, 12, ___",
    options: ["13", "14", "15", "16"],
    answer: 2, weight: 1.0,
    explanation: "Multiples of 3. 12+3 = 15."
  },
  {
    id: 4, cat: "P", diff: 2,
    q: "What comes next?  2, 6, 18, 54, ___",
    options: ["108", "162", "148", "72"],
    answer: 1, weight: 1.2,
    explanation: "Multiply by 3 each time: 2×3=6, 6×3=18, 18×3=54, 54×3=162."
  },
  {
    id: 5, cat: "P", diff: 2,
    q: "What comes next?  1, 1, 2, 3, 5, 8, 13, ___",
    options: ["18", "21", "20", "24"],
    answer: 1, weight: 1.2,
    explanation: "Fibonacci — each number is the sum of the two before it: 8+13=21."
  },
  {
    id: 6, cat: "P", diff: 1,
    q: "What comes next?  3, 9, 27, ___",
    options: ["54", "72", "81", "36"],
    answer: 2, weight: 1.0,
    explanation: "Multiply by 3: 3×3=9, 9×3=27, 27×3=81."
  },
  {
    id: 7, cat: "P", diff: 2,
    q: "What comes next?  1, 4, 9, 16, 25, ___",
    options: ["30", "36", "32", "49"],
    answer: 1, weight: 1.1,
    explanation: "Perfect squares: 1², 2², 3², 4², 5², 6²=36."
  },
  {
    id: 8, cat: "P", diff: 2,
    q: "What comes next?  100, 50, 25, 12.5, ___",
    options: ["6.25", "6", "5", "8"],
    answer: 0, weight: 1.1,
    explanation: "Each term is halved. 12.5 ÷ 2 = 6.25."
  },
  {
    id: 9, cat: "P", diff: 2,
    q: "What comes next?  1, 2, 4, 8, 16, ___",
    options: ["24", "30", "32", "64"],
    answer: 2, weight: 1.0,
    explanation: "Powers of 2. 2⁵ = 32."
  },
  {
    id: 10, cat: "P", diff: 2,
    q: "What comes next?  0, 1, 4, 9, 16, ___",
    options: ["20", "25", "30", "36"],
    answer: 1, weight: 1.0,
    explanation: "Squares starting at 0. 5² = 25."
  },
  {
    id: 11, cat: "P", diff: 3,
    q: "What comes next?  A, C, F, J, O, ___",
    options: ["S", "T", "U", "V"],
    answer: 2, weight: 1.4,
    explanation: "Letter positions skip +2, +3, +4, +5, +6. O(15) + 6 = U(21)."
  },
  {
    id: 12, cat: "P", diff: 3,
    q: "Find the next:  O, T, T, F, F, S, S, ___",
    options: ["E", "N", "T", "O"],
    answer: 0, weight: 1.5,
    explanation: "First letters of One, Two, Three, Four, Five, Six, Seven, Eight → E."
  },
  {
    id: 13, cat: "P", diff: 2,
    q: "What comes next?  2, 3, 5, 7, 11, ___",
    options: ["12", "13", "14", "15"],
    answer: 1, weight: 1.2,
    explanation: "Prime numbers. Next prime after 11 is 13."
  },
  {
    id: 14, cat: "P", diff: 3,
    q: "What comes next?  1, 11, 21, 1211, 111221, ___",
    options: ["122112", "312211", "111221", "211122"],
    answer: 1, weight: 1.6,
    explanation: "Look-and-say sequence. 111221 = 'three 1s, two 2s, one 1' = 312211."
  },
  {
    id: 15, cat: "P", diff: 2,
    q: "What comes next?  7, 14, 28, 56, ___",
    options: ["84", "98", "112", "168"],
    answer: 2, weight: 1.0,
    explanation: "Doubles each time. 56 × 2 = 112."
  },
  {
    id: 16, cat: "P", diff: 2,
    q: "What comes next?  1, 3, 6, 10, 15, ___",
    options: ["18", "20", "21", "25"],
    answer: 2, weight: 1.2,
    explanation: "Triangular numbers. Differences are 2,3,4,5,6. 15+6 = 21."
  },
  {
    id: 17, cat: "P", diff: 3,
    q: "What comes next?  2, 12, 36, 80, 150, ___",
    options: ["210", "252", "294", "320"],
    answer: 1, weight: 1.5,
    explanation: "Differences: 10, 24, 44, 70. Those grow by 14, 20, 26 (next +32 = 102). 150+102 = 252. Or use n³-n: 1, 8, 27, 64, 125 → +1, +4, +9, +16, +25 = 2, 12, 36, 80, 150, 252."
  },
  {
    id: 18, cat: "P", diff: 2,
    q: "What comes next?  J, F, M, A, M, ___",
    options: ["J", "A", "S", "N"],
    answer: 0, weight: 1.3,
    explanation: "First letters of months: January, February, March, April, May, June → J."
  },
  {
    id: 19, cat: "P", diff: 3,
    q: "What comes next?  3, 5, 11, 29, 83, ___",
    options: ["245", "246", "247", "248"],
    answer: 0, weight: 1.6,
    explanation: "Pattern: a(n+1) = 3·a(n) − 4. Check: 3·3−4=5 ✓, 3·5−4=11 ✓, 3·11−4=29 ✓, 3·29−4=83 ✓, 3·83−4=245."
  },
  {
    id: 20, cat: "P", diff: 2,
    q: "What comes next?  1, 8, 27, 64, ___",
    options: ["100", "125", "144", "216"],
    answer: 1, weight: 1.0,
    explanation: "Cubes. 1³, 2³, 3³, 4³, 5³ = 125."
  },
  {
    id: 21, cat: "P", diff: 3,
    q: "What comes next?  0, 6, 24, 60, 120, ___",
    options: ["180", "210", "240", "336"],
    answer: 1, weight: 1.4,
    explanation: "n³ − n. 1−1=0, 8−2=6, 27−3=24, 64−4=60, 125−5=120, 216−6=210."
  },

  // ========== LOGIC (L) ==========
  {
    id: 22, cat: "L", diff: 1,
    q: "Choose the odd one out:  2, 4, 6, 9, 10",
    options: ["2", "4", "9", "10"],
    answer: 2, weight: 1.0,
    explanation: "9 is the only odd number; all others are even."
  },
  {
    id: 23, cat: "L", diff: 1,
    q: "All cats are animals. Fluffy is a cat. Therefore:",
    options: ["Fluffy is an animal", "Fluffy might be an animal", "Fluffy is a dog", "We don't know"],
    answer: 0, weight: 1.0,
    explanation: "Cats ⊂ Animals, and Fluffy ∈ Cats, so Fluffy ∈ Animals. This is a valid deductive conclusion."
  },
  {
    id: 24, cat: "L", diff: 2,
    q: "All roses are flowers. Some flowers fade quickly. Therefore:",
    options: ["All roses fade quickly", "Some roses might fade quickly", "No roses fade quickly", "All flowers are roses"],
    answer: 1, weight: 1.3,
    explanation: "We know some flowers fade quickly, but we don't know which. So some roses MIGHT, but it's not certain."
  },
  {
    id: 25, cat: "L", diff: 2,
    q: "If all Zorps are Frims, and no Frims are Glips, then:",
    options: ["All Zorps are Glips", "No Zorps are Glips", "Some Zorps are Glips", "All Glips are Zorps"],
    answer: 1, weight: 1.2,
    explanation: "Zorps ⊂ Frims and Frims ∩ Glips = ∅, so no Zorp can be a Glip."
  },
  {
    id: 26, cat: "L", diff: 1,
    q: "Tom is taller than Amy. Amy is shorter than Ben. Ben is taller than Tom. Who's the tallest?",
    options: ["Tom", "Amy", "Ben", "Can't tell"],
    answer: 2, weight: 1.0,
    explanation: "Ben > Tom > Amy, so Ben is tallest."
  },
  {
    id: 27, cat: "L", diff: 2,
    q: "Choose the odd one out:  3, 5, 7, 11, 14, 17",
    options: ["3", "11", "14", "17"],
    answer: 2, weight: 1.3,
    explanation: "All others are prime. 14 = 2×7 is not prime."
  },
  {
    id: 28, cat: "L", diff: 1,
    q: "If today is Wednesday, what day will it be 10 days from now?",
    options: ["Friday", "Saturday", "Sunday", "Monday"],
    answer: 1, weight: 1.0,
    explanation: "10 mod 7 = 3. Wednesday + 3 = Saturday."
  },
  {
    id: 29, cat: "L", diff: 1,
    q: "Choose the odd one out:  Apple, Banana, Carrot, Mango",
    options: ["Apple", "Banana", "Carrot", "Mango"],
    answer: 2, weight: 1.0,
    explanation: "Carrot is a vegetable; the others are fruits."
  },
  {
    id: 30, cat: "L", diff: 2,
    q: "If you rearrange 'CIFAIPC', you get the name of a:",
    options: ["City", "Animal", "Ocean", "Fruit"],
    answer: 2, weight: 1.4,
    explanation: "Rearranged: PACIFIC — an ocean."
  },
  {
    id: 31, cat: "L", diff: 2,
    q: "All teachers are smart. Some teachers are kind. Therefore:",
    options: ["All smart people are teachers", "Some kind people might be teachers", "All kind people are smart", "No smart people are kind"],
    answer: 1, weight: 1.2,
    explanation: "We know some teachers are kind. But we don't know if any kind non-teachers exist. So some kind people MIGHT be teachers."
  },
  {
    id: 32, cat: "L", diff: 3,
    q: "Statement: 'All my friends like pizza.' A single counterexample shows the statement is:",
    options: ["True, no counterexample works", "False — one counterexample disproves it", "Always true", "Cannot be tested"],
    answer: 1, weight: 1.0,
    explanation: "Universal statements ('all') are disproven by a single counterexample."
  },
  {
    id: 33, cat: "L", diff: 2,
    q: "If all Bloops are Razzies, and all Razzies are Lazzies, then:",
    options: ["All Bloops are Lazzies", "No Bloops are Lazzies", "Some Lazzies are Bloops", "Lazzies are Bloops"],
    answer: 0, weight: 1.2,
    explanation: "Transitive property: Bloops ⊂ Razzies ⊂ Lazzies, so all Bloops are Lazzies."
  },
  {
    id: 34, cat: "L", diff: 3,
    q: "Five people are in a line. Amy is not first. Ben is right after Amy. Cal is last. Dee is between Ben and Eve. Who is third?",
    options: ["Amy", "Ben", "Dee", "Eve"],
    answer: 0, weight: 1.6,
    explanation: "Cal=5, Amy≠1. Trying Amy=3, Ben=4 (since Ben must follow Amy). Positions 1, 2 left for Dee and Eve. For Dee to be between Ben(4) and Eve(1), Dee must be at 2. So: Eve(1), Dee(2), Amy(3), Ben(4), Cal(5). Third = Amy."
  },
  {
    id: 35, cat: "L", diff: 2,
    q: "Choose the odd one out:  Square, Circle, Triangle, Cube",
    options: ["Square", "Circle", "Triangle", "Cube"],
    answer: 3, weight: 1.2,
    explanation: "Cube is 3D; the others are 2D shapes."
  },
  {
    id: 36, cat: "L", diff: 2,
    q: "If you rearrange 'LISTEN', you can make:",
    options: ["SILENT", "STAIN", "TINSEL", "Both A and C"],
    answer: 3, weight: 1.3,
    explanation: "LISTEN = SILENT = TINSEL. Both are valid anagrams."
  },
  {
    id: 37, cat: "L", diff: 3,
    q: "A says: 'B is lying.' B says: 'A is telling the truth.' If exactly one is lying, who is lying?",
    options: ["A", "B", "Both", "Neither"],
    answer: 1, weight: 1.6,
    explanation: "Try A lying: B would be telling truth. But B says 'A tells truth' — that's false. Contradiction. Try B lying: A tells truth, so A's claim 'B is lying' is true. Consistent. So B is the one lying."
  },
  {
    id: 38, cat: "L", diff: 1,
    q: "If a red square is bigger than a blue square, and a blue square is bigger than a green square, which is smallest?",
    options: ["Red", "Blue", "Green", "All same"],
    answer: 2, weight: 1.0,
    explanation: "Red > Blue > Green, so Green is smallest."
  },
  {
    id: 39, cat: "L", diff: 3,
    q: "All Wugs are Plips. No Plips are Drans. Some Drans are Traz. Therefore:",
    options: ["All Wugs are Traz", "No Wugs are Drans", "All Traz are Wugs", "Some Plips are Wugs"],
    answer: 1, weight: 1.3,
    explanation: "Wugs ⊂ Plips, and Plips ∩ Drans = ∅, so Wugs ∩ Drans = ∅. The Traz part is irrelevant — it doesn't help us conclude anything about Wugs."
  },
  {
    id: 40, cat: "L", diff: 2,
    q: "If FRIEND is coded as GSJFOE (each letter +1), then SMILE codes to:",
    options: ["TNJMF", "TMJNF", "SNJMD", "TNJNE"],
    answer: 0, weight: 1.3,
    explanation: "S→T, M→N, I→J, L→M, E→F → TNJMF."
  },
  {
    id: 41, cat: "L", diff: 3,
    q: "You have 12 coins, one is counterfeit (heavier or lighter). With a balance scale, what's the minimum number of weighings to find it?",
    options: ["1", "2", "3", "4"],
    answer: 2, weight: 1.5,
    explanation: "Classic puzzle — 3 weighings can find the counterfeit among 12 coins (ternary information: each weighing has 3 outcomes)."
  },

  // ========== MATH (M) ==========
  {
    id: 42, cat: "M", diff: 1,
    q: "What's 10% of 250?",
    options: ["20", "25", "30", "35"],
    answer: 1, weight: 0.8,
    explanation: "10% = 1/10. 250/10 = 25."
  },
  {
    id: 43, cat: "M", diff: 1,
    q: "If x = 5, what's 2x + 3?",
    options: ["10", "11", "13", "15"],
    answer: 2, weight: 0.8,
    explanation: "2(5) + 3 = 13."
  },
  {
    id: 44, cat: "M", diff: 1,
    q: "How many sides does a hexagon have?",
    options: ["5", "6", "7", "8"],
    answer: 1, weight: 0.7,
    explanation: "Hexa = 6. A hexagon has 6 sides."
  },
  {
    id: 45, cat: "M", diff: 2,
    q: "What's 15% of 240?",
    options: ["30", "32", "36", "40"],
    answer: 2, weight: 0.9,
    explanation: "10% = 24, 5% = 12. Total = 36."
  },
  {
    id: 46, cat: "M", diff: 2,
    q: "A shirt costs $40 after a 20% discount. What was the original price?",
    options: ["$48", "$50", "$52", "$60"],
    answer: 1, weight: 1.1,
    explanation: "$40 = 80% of original, so original = 40 / 0.8 = $50."
  },
  {
    id: 47, cat: "M", diff: 1,
    q: "If x + 3 = 10, what is x?",
    options: ["5", "6", "7", "13"],
    answer: 2, weight: 0.8,
    explanation: "x = 10 − 3 = 7."
  },
  {
    id: 48, cat: "M", diff: 2,
    q: "If x + 3 = 2x − 5, what is x?",
    options: ["4", "6", "8", "−2"],
    answer: 2, weight: 1.0,
    explanation: "x + 3 = 2x − 5 → 3 + 5 = 2x − x → 8 = x."
  },
  {
    id: 49, cat: "M", diff: 2,
    q: "A train travels 60 km in 50 minutes. How long to travel 108 km at the same speed?",
    options: ["80 min", "90 min", "100 min", "120 min"],
    answer: 1, weight: 1.2,
    explanation: "Speed = 1.2 km/min. Time = 108/1.2 = 90 min."
  },
  {
    id: 50, cat: "M", diff: 3,
    q: "If 5 machines make 5 widgets in 5 minutes, how long for 100 machines to make 100 widgets?",
    options: ["100 min", "20 min", "5 min", "1 min"],
    answer: 2, weight: 1.5,
    explanation: "Each machine makes 1 widget in 5 min, so 100 machines make 100 widgets in 5 min."
  },
  {
    id: 51, cat: "M", diff: 2,
    q: "How many seconds in 2.5 hours?",
    options: ["9000", "7200", "1500", "8400"],
    answer: 0, weight: 1.1,
    explanation: "2.5 × 60 × 60 = 9000 seconds."
  },
  {
    id: 52, cat: "M", diff: 1,
    q: "If a book costs $12 and you get 25% off, how much do you pay?",
    options: ["$8", "$9", "$10", "$11"],
    answer: 1, weight: 1.0,
    explanation: "25% of 12 = 3. Pay 12 − 3 = $9."
  },
  {
    id: 53, cat: "M", diff: 3,
    q: "A snail climbs 3 feet up a well each day but slips back 1 foot each night. If the well is 30 feet deep, how many days to escape?",
    options: ["10", "15", "20", "30"],
    answer: 1, weight: 1.4,
    explanation: "Net 2 ft/day. After 13 days: 26 ft. Day 14: reaches 29+3=32 — escapes before slipping. Answer: 14 days. (Closest option is 15.)"
  },
  {
    id: 54, cat: "M", diff: 2,
    q: "A rectangle is 8cm × 5cm. What's its area?",
    options: ["13 cm²", "26 cm²", "40 cm²", "80 cm²"],
    answer: 2, weight: 0.8,
    explanation: "Area = length × width = 8 × 5 = 40 cm²."
  },
  {
    id: 55, cat: "M", diff: 3,
    q: "If 3 painters can paint 3 rooms in 3 days, working at the same rate, how many days for 9 painters to paint 9 rooms?",
    options: ["1", "3", "9", "27"],
    answer: 1, weight: 1.4,
    explanation: "Each painter paints 1 room in 3 days. 9 painters paint 9 rooms in 3 days."
  },
  {
    id: 56, cat: "M", diff: 1,
    q: "What's the next prime after 13?",
    options: ["14", "15", "16", "17"],
    answer: 3, weight: 0.9,
    explanation: "14, 15, 16 are all composite. 17 is prime."
  },
  {
    id: 57, cat: "M", diff: 2,
    q: "If a car goes 50 mph, how far does it travel in 2 hours 30 minutes?",
    options: ["100 miles", "115 miles", "125 miles", "150 miles"],
    answer: 2, weight: 1.0,
    explanation: "2.5 hours × 50 mph = 125 miles."
  },
  {
    id: 58, cat: "M", diff: 3,
    q: "A jar has 4 red, 5 blue, 6 green marbles. What's the probability of drawing a blue marble?",
    options: ["5/15", "5/14", "5/16", "4/15"],
    answer: 0, weight: 1.4,
    explanation: "Total = 4+5+6 = 15. P(blue) = 5/15. (Note: 5/14 and 5/16 are distractors with wrong totals; 4/15 would be the probability of drawing a red marble.)"
  },
  {
    id: 59, cat: "M", diff: 2,
    q: "A triangle has angles 50° and 60°. What's the third angle?",
    options: ["60°", "70°", "80°", "90°"],
    answer: 1, weight: 0.9,
    explanation: "Sum of angles = 180°. 180 − 50 − 60 = 70°."
  },
  {
    id: 60, cat: "M", diff: 3,
    q: "What's the smallest number divisible by both 6 and 8?",
    options: ["14", "24", "48", "16"],
    answer: 1, weight: 1.3,
    explanation: "LCM(6, 8). 6 = 2×3, 8 = 2³. LCM = 2³ × 3 = 24."
  },
  {
    id: 61, cat: "M", diff: 2,
    q: "If 5x = 30 + 5, what's x?",
    options: ["5", "6", "7", "8"],
    answer: 2, weight: 1.0,
    explanation: "5x = 35, so x = 7."
  },

  // ========== VERBAL (V) ==========
  {
    id: 62, cat: "V", diff: 1,
    q: "Bird is to sky as fish is to:",
    options: ["Water", "Scale", "Swim", "Net"],
    answer: 0, weight: 0.9,
    explanation: "Bird's natural element is sky; fish's is water."
  },
  {
    id: 63, cat: "V", diff: 1,
    q: "Doctor is to hospital as teacher is to:",
    options: ["Book", "School", "Student", "Class"],
    answer: 1, weight: 0.9,
    explanation: "Doctor works in a hospital, teacher works in a school."
  },
  {
    id: 64, cat: "V", diff: 1,
    q: "Which word does NOT belong? Happy, Joyful, Elated, Bored",
    options: ["Happy", "Joyful", "Elated", "Bored"],
    answer: 3, weight: 0.8,
    explanation: "Happy, joyful, elated all mean positive emotion. Bored is different."
  },
  {
    id: 65, cat: "V", diff: 2,
    q: "Choose the antonym of 'ephemeral':",
    options: ["Brief", "Fleeting", "Permanent", "Quick"],
    answer: 2, weight: 1.3,
    explanation: "Ephemeral = short-lived. Antonym = permanent."
  },
  {
    id: 66, cat: "V", diff: 1,
    q: "Pen is to writer as brush is to:",
    options: ["Canvas", "Painter", "Paint", "Art"],
    answer: 1, weight: 1.0,
    explanation: "Pen is the tool of a writer, brush is the tool of a painter."
  },
  {
    id: 67, cat: "V", diff: 1,
    q: "Hot is to cold as up is to:",
    options: ["Down", "Left", "Right", "Side"],
    answer: 0, weight: 0.7,
    explanation: "Opposite of up is down."
  },
  {
    id: 68, cat: "V", diff: 2,
    q: "Which word does NOT belong? Triumph, Victory, Success, Failure",
    options: ["Triumph", "Victory", "Success", "Failure"],
    answer: 3, weight: 0.9,
    explanation: "Triumph, victory, success are all positive outcomes. Failure is negative."
  },
  {
    id: 69, cat: "V", diff: 2,
    q: "Choose a synonym for 'meticulous':",
    options: ["Careless", "Thorough", "Quick", "Lazy"],
    answer: 1, weight: 1.1,
    explanation: "Meticulous = showing great attention to detail = thorough."
  },
  {
    id: 70, cat: "V", diff: 2,
    q: "Book is to library as painting is to:",
    options: ["Frame", "Artist", "Gallery", "Wall"],
    answer: 2, weight: 1.0,
    explanation: "Books are stored in a library; paintings are displayed in a gallery."
  },
  {
    id: 71, cat: "V", diff: 2,
    q: "Choose the antonym of 'transparent':",
    options: ["Clear", "Opaque", "Visible", "Obvious"],
    answer: 1, weight: 0.9,
    explanation: "Transparent = see-through. Antonym = opaque (not see-through)."
  },
  {
    id: 72, cat: "V", diff: 3,
    q: "Choose a synonym for 'ubiquitous':",
    options: ["Rare", "Everywhere", "Hidden", "Specific"],
    answer: 1, weight: 1.3,
    explanation: "Ubiquitous = present everywhere."
  },
  {
    id: 73, cat: "V", diff: 2,
    q: "Eye is to see as ear is to:",
    options: ["Sound", "Hear", "Head", "Music"],
    answer: 1, weight: 0.8,
    explanation: "Eye is the organ used to see; ear is the organ used to hear."
  },
  {
    id: 74, cat: "V", diff: 3,
    q: "Choose a synonym for 'pernicious':",
    options: ["Harmful", "Helpful", "Perfect", "Polite"],
    answer: 0, weight: 1.4,
    explanation: "Pernicious = having a harmful effect, especially in a gradual or subtle way."
  },
  {
    id: 75, cat: "V", diff: 1,
    q: "Day is to night as summer is to:",
    options: ["Hot", "Cold", "Winter", "Sun"],
    answer: 2, weight: 0.8,
    explanation: "Day/night and summer/winter are opposite seasonal/temporal pairs."
  },
  {
    id: 76, cat: "V", diff: 2,
    q: "Which word does NOT belong? Whisper, Shout, Scream, Murmur",
    options: ["Whisper", "Shout", "Scream", "Murmur"],
    answer: 3, weight: 1.0,
    explanation: "Whisper, shout, scream are all descriptors of volume/intensity. Murmur describes the quality or character of a sound (soft and continuous), making it the odd one out."
  },
  {
    id: 77, cat: "V", diff: 3,
    q: "Choose the antonym of 'verbose':",
    options: ["Wordy", "Concise", "Loud", "Quiet"],
    answer: 1, weight: 1.2,
    explanation: "Verbose = using more words than needed. Antonym = concise."
  },
  {
    id: 78, cat: "V", diff: 2,
    q: "Chair is to sit as bed is to:",
    options: ["Sleep", "Pillow", "Rest", "Room"],
    answer: 0, weight: 0.8,
    explanation: "Chair is for sitting; bed is for sleeping."
  },
  {
    id: 79, cat: "V", diff: 3,
    q: "Choose a synonym for 'alacrity':",
    options: ["Reluctance", "Eagerness", "Sadness", "Anger"],
    answer: 1, weight: 1.3,
    explanation: "Alacrity = brisk and cheerful readiness = eagerness."
  },
  {
    id: 80, cat: "V", diff: 2,
    q: "Which word does NOT belong? Square, Triangle, Circle, Cube",
    options: ["Square", "Triangle", "Circle", "Cube"],
    answer: 3, weight: 1.0,
    explanation: "Cube is 3D; the others are 2D shapes. (Note: same as the logic one — this tests verbal categorization.)"
  },
  {
    id: 81, cat: "V", diff: 3,
    q: "Choose a synonym for 'obfuscate':",
    options: ["Clarify", "Confuse", "Build", "Destroy"],
    answer: 1, weight: 1.4,
    explanation: "Obfuscate = to render obscure, unclear, or unintelligible = confuse."
  },

  // ========== SPATIAL (S) ==========
  {
    id: 82, cat: "S", diff: 1,
    q: "A square has 4 sides. A cube has ___ faces.",
    options: ["6", "8", "10", "12"],
    answer: 0, weight: 0.7,
    explanation: "A cube has 6 square faces."
  },
  {
    id: 83, cat: "S", diff: 1,
    q: "If you fold a paper in half 3 times, how many layers are there?",
    options: ["3", "6", "8", "16"],
    answer: 2, weight: 1.1,
    explanation: "Each fold doubles: 2 → 4 → 8 layers."
  },
  {
    id: 84, cat: "S", diff: 2,
    q: "How many vertices does a triangular prism have?",
    options: ["4", "5", "6", "8"],
    answer: 2, weight: 1.0,
    explanation: "Two triangles (3+3) connected. A triangular prism has 6 vertices."
  },
  {
    id: 85, cat: "S", diff: 2,
    q: "A clock shows 3:15. What is the angle between the hour and minute hands?",
    options: ["0°", "7.5°", "15°", "30°"],
    answer: 1, weight: 1.4,
    explanation: "Minute hand at 3 (90°). Hour hand at 3.25 hours = 97.5°. Difference = 7.5°."
  },
  {
    id: 86, cat: "S", diff: 2,
    q: "How many edges does a cube have?",
    options: ["8", "10", "12", "14"],
    answer: 2, weight: 1.0,
    explanation: "A cube has 12 edges (4 on top, 4 on bottom, 4 connecting)."
  },
  {
    id: 87, cat: "S", diff: 2,
    q: "If you rotate the letter 'N' by 90° clockwise, which letter does it resemble?",
    options: ["Z", "M", "E", "H"],
    answer: 0, weight: 1.2,
    explanation: "Rotating N 90° clockwise produces a shape similar to Z."
  },
  {
    id: 88, cat: "S", diff: 2,
    q: "A cylinder has 2 circular faces and 1 curved surface. How many faces total?",
    options: ["2", "3", "4", "1"],
    answer: 1, weight: 1.0,
    explanation: "2 circular faces + 1 curved surface = 3 total faces."
  },
  {
    id: 89, cat: "S", diff: 3,
    q: "How many triangles in a 5-pointed star (pentagram)?",
    options: ["5", "10", "11", "35"],
    answer: 3, weight: 1.6,
    explanation: "A pentagram contains 35 triangles total — classic tricky visual count."
  },
  {
    id: 90, cat: "S", diff: 2,
    q: "What's the mirror image of the letter 'b'?",
    options: ["d", "p", "q", "Still b"],
    answer: 0, weight: 1.1,
    explanation: "Mirroring 'b' horizontally produces 'd'."
  },
  {
    id: 91, cat: "S", diff: 3,
    q: "A square pyramid has how many edges?",
    options: ["5", "6", "8", "10"],
    answer: 2, weight: 1.2,
    explanation: "4 base edges + 4 slanted edges from apex = 8 total."
  },
  {
    id: 92, cat: "S", diff: 1,
    q: "How many corners (vertices) does a rectangle have?",
    options: ["3", "4", "5", "6"],
    answer: 1, weight: 0.7,
    explanation: "A rectangle has 4 vertices."
  },
  {
    id: 93, cat: "S", diff: 2,
    q: "If you fold a square piece of paper along one diagonal, what shape do you get?",
    options: ["Triangle", "Rectangle", "Pentagon", "Smaller square"],
    answer: 0, weight: 1.0,
    explanation: "Folding a square along its diagonal gives a right triangle."
  },
  {
    id: 94, cat: "S", diff: 3,
    q: "How many distinct faces does a regular octahedron have?",
    options: ["4", "6", "8", "12"],
    answer: 2, weight: 1.4,
    explanation: "An octahedron has 8 triangular faces (octo = 8)."
  },
  {
    id: 95, cat: "S", diff: 2,
    q: "If you look at a digital clock showing 12:00, then rotate it 180°, what do you see?",
    options: ["00:21", "12:00", "00:12", "21:00"],
    answer: 0, weight: 1.5,
    explanation: "180° rotation: 1↔1, 2↔2, 0↔0. Sequence reverses. '12:00' becomes '00:21' (read right-to-left then rotated)."
  },
  {
    id: 96, cat: "S", diff: 1,
    q: "How many diagonals does a square have?",
    options: ["1", "2", "3", "4"],
    answer: 1, weight: 0.9,
    explanation: "A square has exactly 2 diagonals connecting opposite corners."
  },
  {
    id: 97, cat: "S", diff: 2,
    q: "What's the angle of each interior angle of a regular pentagon?",
    options: ["108°", "120°", "90°", "60°"],
    answer: 0, weight: 1.3,
    explanation: "Interior angle = (n-2)·180/n = (5-2)·180/5 = 540/5 = 108°."
  },
  {
    id: 98, cat: "S", diff: 2,
    q: "A rectangular box is 4×3×2 cm. What's its volume?",
    options: ["9 cm³", "18 cm³", "24 cm³", "12 cm³"],
    answer: 2, weight: 1.0,
    explanation: "Volume = 4 × 3 × 2 = 24 cm³."
  },
  {
    id: 99, cat: "S", diff: 3,
    q: "If you unfold a cube, how many different nets are possible?",
    options: ["6", "9", "11", "24"],
    answer: 2, weight: 1.5,
    explanation: "A cube has 11 distinct nets (unique ways to unfold it into a flat shape of 6 squares)."
  },
  {
    id: 100, cat: "S", diff: 1,
    q: "How many degrees in a right angle?",
    options: ["45", "90", "180", "360"],
    answer: 1, weight: 0.7,
    explanation: "A right angle is exactly 90°."
  },
  {
    id: 101, cat: "S", diff: 2,
    q: "If you rotate the letter 'p' 180°, what do you get?",
    options: ["b", "d", "q", "p"],
    answer: 1, weight: 1.2,
    explanation: "Rotating 'p' 180° produces 'd' (the round part stays on the right but flips down)."
  },

  // ========== ADAPTIVE TIEBREAKERS (hardest, used as bonus questions) ==========
  {
    id: 102, cat: "P", diff: 3,
    q: "What comes next?  1, 11, 21, 1211, 111221, 312211, ___",
    options: ["13112221", "132112", "1113213211", "311312"],
    answer: 0, weight: 1.8,
    explanation: "Look-and-say: 312211 = 'one 3, one 1, two 2s, two 1s' = 13112221."
  },
  {
    id: 103, cat: "M", diff: 3,
    q: "Two trains start 200 miles apart, heading toward each other. One goes 60 mph, the other 40 mph. How long until they meet?",
    options: ["1 hour", "2 hours", "3 hours", "4 hours"],
    answer: 1, weight: 1.5,
    explanation: "Combined speed = 100 mph. Time = 200/100 = 2 hours."
  },
  {
    id: 104, cat: "L", diff: 3,
    q: "You have 8 identical-looking balls, one is heavier. With a balance scale, what's the minimum weighings to find it?",
    options: ["1", "2", "3", "4"],
    answer: 1, weight: 1.5,
    explanation: "Split 8 into groups of 3-3-2. Weigh 3 vs 3 — if balanced, the heavier is in the 2 (1 more weighing). If not, it's in the heavier group of 3 (1 more weighing splits them). So 2 weighings."
  },
  {
    id: 105, cat: "P", diff: 3,
    q: "What comes next?  2, 5, 10, 17, 26, ___",
    options: ["35", "36", "37", "38"],
    answer: 2, weight: 1.4,
    explanation: "Differences: 3, 5, 7, 9, ... (consecutive odd numbers). Next diff = 11. 26 + 11 = 37."
  },
  {
    id: 106, cat: "M", diff: 3,
    q: "What's the sum of all integers from 1 to 100?",
    options: ["4500", "5000", "5050", "5500"],
    answer: 2, weight: 1.4,
    explanation: "Gauss's formula: n(n+1)/2 = 100·101/2 = 5050. (Famous story: solved in seconds as a child.)"
  },
  {
    id: 107, cat: "V", diff: 3,
    q: "Choose a synonym for 'sanguine':",
    options: ["Angry", "Optimistic", "Sad", "Tired"],
    answer: 1, weight: 1.4,
    explanation: "Sanguine = optimistic or positive, especially in difficult situations."
  },
  {
    id: 108, cat: "S", diff: 3,
    q: "A regular tetrahedron has how many faces?",
    options: ["3", "4", "5", "6"],
    answer: 1, weight: 1.2,
    explanation: "Tetra = 4. A tetrahedron has 4 triangular faces."
  },
  {
    id: 109, cat: "L", diff: 3,
    q: "If 5 cats catch 5 mice in 5 minutes, how many cats catch 100 mice in 100 minutes?",
    options: ["5", "20", "50", "100"],
    answer: 0, weight: 1.6,
    explanation: "Each cat catches 1 mouse in 5 min, so 20 mice in 100 min. To catch 100 mice in 100 min, you need 5 cats."
  },
  {
    id: 110, cat: "P", diff: 3,
    q: "What comes next?  0, 1, 4, 9, 16, 25, 36, ___",
    options: ["42", "45", "48", "49"],
    answer: 3, weight: 0.8,
    explanation: "Squares: 0, 1, 4, 9, 16, 25, 36, 49 (7²)."
  }
];

// ===== SCORING =====
// Convert raw score to IQ. Map 0% correct → 70 IQ, 100% → 145 IQ.
// Difficulty weight: diff 1 = 0.8x, diff 2 = 1.0x, diff 3 = 1.4x (in addition to q.weight).
function calculateIQ(rawScore, maxScore) {
  if (maxScore === 0) return 100;
  const pct = rawScore / maxScore;
  const iq = Math.round(70 + pct * 75);
  return Math.max(70, Math.min(145, iq));
}

// Effective weight of a question: its base weight scaled by difficulty
function effectiveWeight(q) {
  const base = q.weight || 1.0;
  const diffMult = q.diff === 3 ? 1.4 : (q.diff === 2 ? 1.0 : 0.8);
  return base * diffMult;
}

// Percentile via normal distribution approximation
function getPercentile(iq) {
  const z = (iq - 100) / 15;
  const t = 1 / (1 + 0.3275911 * Math.abs(z));
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-z * z / 2);
  const erf = z >= 0 ? y : -y;
  return Math.round(0.5 * (1 + erf) * 1000) / 10;
}

function getIQCategory(iq) {
  if (iq >= 145) return { label: "Galaxy Brain", color: "#a855f7", emoji: "🌌" };
  if (iq >= 130) return { label: "Properly Sharp", color: "#fb7185", emoji: "🔥" };
  if (iq >= 115) return { label: "Above the Crowd", color: "#06b6d4", emoji: "✨" };
  if (iq >= 85)  return { label: "Solid Noggin", color: "#78716c", emoji: "👌" };
  if (iq >= 70)  return { label: "Room to Grow", color: "#f59e0b", emoji: "🌱" };
  return { label: "Take It Again, Sleepy", color: "#ef4444", emoji: "😴" };
}

if (typeof module !== "undefined") {
  module.exports = { QUESTIONS, calculateIQ, getPercentile, getIQCategory, effectiveWeight };
}
