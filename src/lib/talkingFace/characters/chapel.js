// The chaplain in the revival tent on /hailmary. All positions are pixels in the picture, from
// its top left. carny.js explains each field.

export const chapel = {
  id: "chapel",
  picture: "/images/preacher_face.webp",
  size: [1000, 1278],
  skin: "#d6bd9c",
  // His picture is brighter than his painted face.
  tint: [0.76, 0.66, 0.6],
  mouthSize: 1.6, // the most the test page's slider goes to; he is seen from the back of the tent
  mouth: {
    center: [490, 941],
    halfWidth: 146,
    lipDrop: 68,
    lipLift: 18,
    jawDrop: 14,
    jawBlend: 125,
    corner: 0.45,
  },
  eyes: [
    [194, 345, 288, 130, -0.17],
    [660, 809, 290, 131, 0.17],
  ],
  brow: { centerX: 495, halfWidth: 480, y: [50, 130, 425, 530], travel: 26, tilt: 30 },
  smile: { travel: 28, bandY: [32, 74] },
  head: { center: [495, 640], radius: [520, 710], pivot: [495, 1380] },

  acting: {
    chapel_greet_first_01: [["", "smile"], ["and the collection", "neutral"], ["Sit wherever", "scowl"]],
    chapel_greet_first_02: [["", "surprised"], ["Welcome, pilgrim", "smile"], ["I offer", "neutral"], ["and I am told", "smile"]],
    chapel_greet_return_01: [["", "smile"], ["The field has", "frown"], ["I do not yet", "scowl"]],
    chapel_greet_return_02: [["", "neutral"], ["and the truth", "surprised"], ["Take your time", "smile"]],
    chapel_greet_return_03: [["", "smile"], ["Most of them", "neutral"], ["Very few", "frown"]],
    chapel_greet_return_04: [["", "neutral"], ["I keep a ledger", "scowl"], ["The ledger is", "smile"]],
    chapel_greet_return_05: [["", "frown"], ["and the other half", "smile"]],
    chapel_greet_return_06: [["", "scowl"], ["We share", "neutral"], ["Some nights it can", "smile"]],
    chapel_greet_return_07: [["", "scowl"], ["I can tell", "neutral"], ["People walk", "surprised"]],
    chapel_greet_return_08: [["", "smile"], ["A preacher has", "neutral"], ["and the tent", "frown"]],
    chapel_greet_frequent_01: [["", "surprised"], ["Either your", "neutral"], ["or my bench", "smile"], ["I have checked", "scowl"]],
    chapel_greet_frequent_02: [["", "smile"], ["Not my most", "scowl"], ["but faithful", "smile"]],
    chapel_sermon_01: [["", "neutral"], ["The ground does not", "scowl"], ["It held", "neutral"], ["Humility", "smile"], ["Learn from", "neutral"]],
    chapel_sermon_02: [["", "neutral"], ["is a casino", "scowl"], ["The neighbour did", "frown"], ["Some nights", "neutral"], ["I will tell you which side has chairs", "smile"]],
    chapel_sermon_03: [["", "scowl"], ["I keep", "neutral"], ["It simply", "smile"], ["You would be", "surprised"]],
    chapel_sermon_04: [["", "scowl"], ["You know", "neutral"], ["The one that glows", "surprised"], ["That is a consequence", "scowl"], ["Confession is", "neutral"], ["Bring a coat", "smile"]],
    chapel_sermon_05: [["", "neutral"], ["Let me tell", "scowl"], ["is a layer your", "surprised"], ["This field does", "neutral"], ["It rewards", "smile"], ["but do not", "scowl"]],
    chapel_sermon_06: [["", "neutral"], ["It is a conversation", "smile"], ["I am canvas", "frown"], ["here is something", "smile"], ["Nobody is", "neutral"], ["But the tent", "scowl"]],
    chapel_sermon_07: [["", "neutral"], ["I asked whose", "surprised"], ["He said", "frown"], ["Friend", "scowl"], ["Penance", "neutral"], ["I will know", "smile"]],
    chapel_sermon_08: [["", "smile"], ["She does not absolve", "neutral"], ["That office", "scowl"], ["She has", "neutral"], ["I have the tent", "frown"], ["Between us", "smile"], ["Do not make", "scowl"]],
    chapel_sermon_09: [["", "frown"], ["That is the tattoo", "smile"], ["What I offer", "neutral"], ["Then go back", "smile"], ["The oil will", "frown"]],
    chapel_sermon_10: [["", "neutral"], ["it is a time machine", "surprised"], ["I have noticed", "scowl"], ["Confession is", "smile"]],
    chapel_sermon_11: [["", "neutral"], ["The walk to", "frown"], ["and the boardwalk", "scowl"], ["I do not say", "neutral"], ["and my chairs", "smile"]],
    chapel_sermon_12: [["", "neutral"], ["Nobody out here", "smile"], ["Everybody", "frown"], ["My job", "neutral"], ["Sermon is over", "smile"], ["Choose well", "scowl"]],
  },

  mesh: {
    face: "Face2",
    hides: ["Face1", "Face3"], // painted face; eyes and brow
    points: [
      [0.464, 0, 490, 32], [0.978, 0.032, 938, 158], [0, 0.123, 32, 144],
      [1, 0.446, 925, 611], [0.528, 0.502, 490, 606], [0.084, 0.519, 51, 616],
      [0.759, 0.684, 691, 867], [0.555, 0.692, 492, 853], [0.364, 0.713, 296, 874],
      [0.766, 0.809, 684, 1023], [0.392, 0.834, 307, 1033], [0.577, 0.843, 495, 1053],
      [0.976, 0.863, 867, 1103], [0.216, 0.912, 122, 1125], [0.599, 1, 497, 1257],
    ],
    triangles: [
      8, 10, 7, 7, 10, 11, 14, 11, 13, 11, 10, 13, 10, 8, 13, 13, 8, 5, 8, 7, 5, 5, 7, 4, 2, 5, 0, 5, 4, 0,
      9, 6, 7, 4, 7, 3, 7, 6, 3, 3, 6, 12, 6, 9, 12, 14, 12, 11, 12, 9, 11, 9, 7, 11, 4, 3, 0, 3, 1, 0,
    ],
  },
};
