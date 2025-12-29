window.VN_STORY = {
  "meta": {
    "title": "VN Shell Working",
    "version": 1
  },
  "chapters": [
    {
      "id": "ch1",
      "title": "Chapter 1 — Arrival",
      "episodes": [
        {
          "id": "ep1",
          "title": "Episode 1.1 — First Steps",
          "entry": {
            "scene": "intro",
            "i": 0
          }
        }
      ]
    }
  ],
  "scenes": {
    "intro": [
      {
        "cmd": "bg",
        "src": "assets/bg/room.jpg"
      },
      {
        "cmd": "show",
        "pos": "center",
        "src": "assets/sprites/leo.png",
        "name": "Leo"
      },
      {
        "say": {
          "who": "",
          "text": "(Narration) Tap/click/Space to advance. Open ☰ for menu."
        }
      },
      {
        "say": {
          "who": "Leo",
          "text": "On mobile, the center sprite will swap to whoever is speaking."
        }
      },
      {
        "cmd": "show",
        "pos": "left",
        "src": "assets/sprites/amy.png",
        "name": "Amy"
      },
      {
        "cmd": "show",
        "pos": "right",
        "src": "assets/sprites/sam.png",
        "name": "Sam"
      },
      {
        "say": {
          "who": "Amy",
          "text": "Hi! I’m on the left on desktop."
        }
      },
      {
        "say": {
          "who": "Sam",
          "text": "And I’m on the right on desktop."
        }
      },
      {
        "choice": {
          "prompt": "Which route?",
          "options": [
            {
              "text": "Go joke route",
              "goto": {
                "scene": "joke",
                "i": 0
              }
            },
            {
              "text": "Go confident route",
              "goto": {
                "scene": "confident",
                "i": 0
              }
            }
          ]
        }
      }
    ],
    "joke": [
      {
        "cmd": "bg",
        "src": "assets/bg/room.jpg"
      },
      {
        "say": {
          "who": "Leo",
          "text": "If this goes badly, I’ll pretend I’m here for a sandwich review."
        }
      },
      {
        "say": {
          "who": "Amy",
          "text": "Bold strategy."
        }
      },
      {
        "end": true
      }
    ],
    "confident": [
      {
        "cmd": "bg",
        "src": "assets/bg/room.jpg"
      },
      {
        "say": {
          "who": "Leo",
          "text": "Confidence is fear wearing a better outfit."
        }
      },
      {
        "say": {
          "who": "Sam",
          "text": "That’s the spirit."
        }
      },
      {
        "end": true
      }
    ]
  }
};
