/* Gym Tracker — the form videos played inside the page.
   CLIPS   one list per movement, best first: [YouTube video id, 1 = vertical (a Short) or 0 = wide, the creator]
   CLIP_OF which list belongs to an exercise, or to alternative n ("<exercise>~<n>")
   The videos belong to their creators and stream from YouTube; nothing is copied into this project. To change one, swap its id:
   it is the part after "v=" or "/shorts/" in a YouTube address. If a creator turns embedding off, the reel skips to the next clip. */
(function () {
  "use strict";
  var G = window.GYM;

  G.CLIPS = {
    ab_machine: [
      ["CNHS2OoUi30", 0, "Live Lean TV Daily Exercises"],
      ["0kLWho-pEdQ", 0, "Hammer Fitness"],
      ["zDSvdyyxH4w", 0, "Trifocus Fitness Academy"],
      ["eOP65RBbLmE", 0, "grimey273"]
    ],
    arnold: [
      ["9fTcDNikxPE", 1, "MuscleMotion 3D"],
      ["6Z15_WdXmVw", 0, "Buff Dudes"],
      ["ris9tKqMwgU", 0, "ATHLEAN-X™"],
      ["KXNh5_ZAPR8", 0, "Brian Schmitt Fitness"]
    ],
    back_ext: [
      ["OMb1VFQK9Tk", 0, "Physique Development"],
      ["Hg6dMHjPO9Q", 0, "The Fitting Rooms Personal Training Gym"],
      ["7Z-FQ_yA7uM", 0, "Erik Rokisky | Founder of SquatWedgiez"],
      ["2zmXmMY_dL4", 0, "Caroline Juster"]
    ],
    ball_curl: [
      ["GKMD68CZfFM", 0, "FITBODY with Julie Lohre"],
      ["Nhd-4J7cn70", 0, "GymEquipmentSydney"],
      ["jgjAmL_wPq4", 0, "Ashley Sterling"],
      ["fS09PGk0hAo", 0, "Adrian Crowe"]
    ],
    band_curl: [
      ["NJCUvjQqKnQ", 1, "Feel Good Life with Coach Todd"],
      ["5O9Or91RUaA", 1, "BuckBanditP"],
      ["SmD8uZ_TFtk", 1, "Geeked Rehab"]
    ],
    band_fly: [
      ["J1mm_naNpNo", 1, "Clench Fitness"],
      ["8zayKW1skQg", 0, "PersonalBestOz"],
      ["UpyX0O740Gg", 0, "Home Gym Fitness Channel"],
      ["tuXShDbKCsE", 0, "Adrian Matei"]
    ],
    band_hammer: [
      ["2Zrmupn6kjg", 0, "Clench Fitness"],
      ["RP1b_3eZO7g", 0, "BACK2BASICS"],
      ["b2Ddxd5igkg", 0, "Purely Fit"],
      ["PL3xg4bzMCw", 0, "BJ Gaddour"]
    ],
    band_lat_raise: [
      ["XCyNaUmnwas", 1, "Undersun Fitness"],
      ["dlpKA2gzdEA", 1, "The Diabetes Resistance"],
      ["kn-E0-o4zV0", 0, "Horton Barbell"],
      ["kjsudK3yWMs", 0, "AFPT"]
    ],
    band_pulldown: [
      ["nmY4MTSFln8", 1, "Digg Deep Fitness & Nutrition"],
      ["VxCt-KKvzBQ", 0, "Hammer Fitness"],
      ["94A3JVWqpdg", 0, "Rehab My Patient"],
      ["o5bXFrdw5iI", 0, "Clench Fitness"]
    ],
    band_row: [
      ["hCynWHk2dmw", 1, "Clench Fitness"],
      ["9kxo5MSlICU", 1, "Girls Gone Strong | Women's Health & Fitness"],
      ["5DwXSuh8DQE", 1, "CHRISTINA DORNER"],
      ["Hsxv_JPf9LQ", 1, "NeuStrength | Kettlebells, Mobility & Surf Fitness"],
      ["LSkyinhmA8k", 0, "Get Healthy U - with Chris Freytag"]
    ],
    bayesian: [
      ["w3sXATQzGvc", 1, "Andrew Kwong (DeltaBolic)"],
      ["EhC6ejgDGF0", 1, "Hazzytrainer"],
      ["S6HnE1fDlaI", 0, "Rune | FitByRune"],
      ["teiR8q8nCE8", 0, "ATLASTHETICS"]
    ],
    bb_curl: [
      ["HxVHLuTEdj8", 1, "KC FITNESS"],
      ["9_ijHhcwlkM", 1, "Max Euceda"],
      ["_Z2WH41oRR8", 1, "Just Click"],
      ["kwG2ipFRgfo", 0, "Howcast"]
    ],
    bb_ohp: [
      ["zoN5EH50Dro", 1, "Andrew Kwong (DeltaBolic)"],
      ["4LBVP2Oe7fg", 1, "Andrew Kwong (DeltaBolic)"],
      ["afR3tPH6y_g", 1, "Average To Jacked"],
      ["CDX3jifKqZ4", 1, "PowerliftingTechnique"]
    ],
    bb_rdl: [
      ["XZCGe8uELoY", 1, "amit kuhad"],
      ["vJ4o3jgG-8w", 1, "KingTairon"],
      ["zdip4iexlxg", 1, "Nuffield Health"],
      ["JCXUYuzwNrM", 0, "ScottHermanFitness"]
    ],
    bb_row: [
      ["Nqh7q3zDCoQ", 1, "Jeremy Ethier Shorts"],
      ["iQNwcZBlex4", 1, "Pure Motion Fitness"],
      ["FWJR5Ve8bnQ", 0, "Max Euceda"],
      ["l64i5zVjCu0", 0, "Steev"]
    ],
    bb_shrug: [
      ["larn3Asl6oM", 0, "PureGym"],
      ["tuNT1yeZUx0", 0, "Fitway - Workout Trainer"],
      ["X26Ji1j9LWA", 0, "The Strength Institute"],
      ["q4x4syK-eXM", 0, "Horton Barbell"]
    ],
    bench: [
      ["_FkbD0FhgVE", 1, "Andrew Kwong (DeltaBolic)"],
      ["5NStATS0zrw", 1, "Andrew Kwong (DeltaBolic)"],
      ["vBOtFaX8_1E", 1, "Andrew Kwong (DeltaBolic)"],
      ["0cXAp6WhSj4", 1, "Jeremy Ethier"],
      ["rT7DgCr-3pg", 0, "ScottHermanFitness"]
    ],
    bulgarian: [
      ["Cow3ESXmrTU", 1, "Andrew Kwong (DeltaBolic)"],
      ["o7yFuIR9XVU", 1, "ATHLEAN-X™"],
      ["SMX-o6uob88", 1, "Andy Vincent"],
      ["2C-uNgKwPLE", 0, "ScottHermanFitness"]
    ],
    cable_cross: [
      ["I-Ue34qLxc4", 1, "Andrew Kwong (DeltaBolic)"],
      ["tGXIQR89-JE", 1, "Andrew Kwong (DeltaBolic)"],
      ["J2h--eoHK_U", 1, "Andrew Kwong (DeltaBolic)"],
      ["ivHwc6_Jk1g", 1, "JayCutlerTV"],
      ["taI4XduLpTk", 0, "LIVESTRONG"]
    ],
    cable_crunch: [
      ["ToJeyhydUxU", 0, "Testosterone Nation"],
      ["NJQROeaBiVE", 0, "KevinLisakFitness"],
      ["b9FJ4hIK3pI", 0, "nutritioneering"],
      ["0KEP6A1deBE", 0, "Travis Tarrant"]
    ],
    cable_curl: [
      ["CrbTqNOlFgE", 1, "Andrew Kwong (DeltaBolic)"],
      ["l4rYJJH22Mk", 1, "KevTheTrainer"],
      ["3KEd1Fsf020", 1, "All Strong Fitness"],
      ["d7friQusjF8", 0, "Vivian Ngo"]
    ],
    cable_fly_1: [
      ["sLfbgx3BuLo", 1, "88 Fitness Training LLC"],
      ["lCAAPoM_98Q", 1, "Kraken Exercise Library"],
      ["UWAEoevMaZU", 0, "Fitway - Workout Trainer"]
    ],
    cable_lat_raise: [
      ["LiWt_ci2478", 1, "Kraken Exercise Library"],
      ["ZZYpkGiPcgk", 1, "Colossus Fitness"],
      ["epjuphvl0is", 0, "Jack Cooper"],
      ["f_OGBg2KxgY", 1, "Jeff Nippard"],
      ["wou8FwbretY", 1, "Rachel Gregory"]
    ],
    cable_oh_ext: [
      ["AZ7yNOQoSV4", 1, "The Reform Lab Osteopathy"],
      ["hzALkeq748Y", 0, "Revive Stronger"],
      ["AUsSlsBu5eg", 0, "Champion Method"],
      ["l4i7iDLiMXs", 0, "Fit Father Project - Fitness For Busy Fathers"]
    ],
    cable_rev_curl: [
      ["REBkKW2gbKQ", 1, "THE HUNGRY ELITE"],
      ["dSte0vm2FDo", 0, "Joshua David Taubes"],
      ["4h_fI371iPA", 0, "Joshua David Taubes"],
      ["4U2tiGjXobY", 1, "Testosterone Nation"]
    ],
    cable_rev_fly: [
      ["FeERX9UwspY", 1, "Andrew Kwong (DeltaBolic)"],
      ["GxOVpVQa6OE", 1, "Colossus Fitness"],
      ["hWrcGjjd9VU", 1, "Colossus Fitness"],
      ["QRUaTRQ_M64", 1, "Average To Jacked"]
    ],
    cable_row: [
      ["wAU8VdcRAMQ", 1, "Andrew Kwong (DeltaBolic)"],
      ["cAeBmvpt31A", 1, "FIT LIFE REGIME"],
      ["GZbfZ033f74", 0, "ScottHermanFitness"],
      ["oFtfkSElE0s", 0, "Hammer Fitness"]
    ],
    cable_shrug: [
      ["w7Mqfu4F5Qw", 0, "U.S. Forces Fitness"],
      ["quh6n4ZmJjA", 0, "Fitway - Workout Trainer"],
      ["vYNfLcbkkVU", 0, "athletesdotcom"]
    ],
    calf_legpress: [
      ["dhRz1Ns60Zg", 0, "PureGym"],
      ["sluiSitVePs", 0, "Mike Dewar | J2FIT Strength & Conditioning"],
      ["gU-NeDmjmIc", 0, "Hammer Fitness"],
      ["RFSe2KS6bDQ", 0, "Jack Cooper"]
    ],
    calf_seated: [
      ["0yy_6LyjoWI", 1, "Clench Fitness"],
      ["A20iize9ZYs", 1, "GoodeFit Video Hub"],
      ["B5MKjeSeM7g", 1, "Broser Built"],
      ["qX9uJKtOhNo", 0, "FitnessScape"]
    ],
    calf_single: [
      ["1D7s-VyLq0Y", 0, "Precision Nutrition"],
      ["PTn6icEeH3Y", 0, "FITTR"],
      ["sHMKqvJ0I4U", 0, "Wellness with Joshua"],
      ["QVmvkT5tByg", 0, "Kaylee Jollota"]
    ],
    calf_standing: [
      ["N1Qn84y9i3s", 1, "Andrew Kwong (DeltaBolic)"],
      ["4HQ8Am9IuME", 0, "Mike Dewar | J2FIT Strength & Conditioning"],
      ["gwLzBJYoWlI", 0, "LIVESTRONG"],
      ["ndQc4mz4mBU", 0, "Steev"]
    ],
    cgbp: [
      ["nEF0bv2FW94", 0, "ScottHermanFitness"],
      ["UYJsFzqdgK4", 0, "ScottHermanFitness"],
      ["DzA2xZhDGeo", 0, "PureGym"],
      ["KpmPnqIJcZU", 0, "Live Lean TV Daily Exercises"]
    ],
    chest_dip: [
      ["I2NLLwob9ZQ", 1, "Malin Malle"],
      ["vFupc4h2IFg", 1, "Sweeney Fitness"],
      ["vi1-BOcj3cQ", 0, "ATHLEAN-X™"],
      ["Rs7inDV-tPY", 0, "WorkoutEndomondo"]
    ],
    chinup: [
      ["Oi3bW9nQmGI", 1, "SaturnoMovement"],
      ["r4PGhnfiEdU", 0, "Mike Dewar | J2FIT Strength & Conditioning"],
      ["T78xCiw_R6g", 0, "LIVESTRONG"],
      ["e-izgGLycCI", 0, "Made Possible Personal Training"]
    ],
    close_pulldown: [
      ["tv1oJBlZlYw", 1, "Colossus Fitness"],
      ["wrt5Y25QbH4", 1, "Sweeney Fitness"],
      ["nJglfJsPTJ8", 1, "Asho fitness official"],
      ["o31r8F5r1WI", 1, "Gemma O'Hare"],
      ["8hzVLzu-RJk", 0, "nutritioneering"]
    ],
    close_pushup: [
      ["xTq_gg8F9Gs", 1, "Modern Athlete Strength Systems"],
      ["zGEkpb42jhU", 0, "Live Lean TV Daily Exercises"],
      ["0LZF3OY87uU", 0, "FIT.nl"],
      ["rG-rAMxA9Lo", 0, "Body Smart Training"]
    ],
    cross_hammer: [
      ["7MrzVaPM0Uw", 0, "Horton Barbell"],
      ["ZcOXJzF62tE", 0, "LLL Exercise Library"],
      ["JzNxtFpbiCQ", 0, "FunctionalMuscleFitness"],
      ["TXgqIvYORgU", 0, "OriGym"]
    ],
    csr_db: [
      ["2ByilQ4NaAs", 1, "Andrew Kwong (DeltaBolic)"],
      ["jrxqkoY7OC0", 1, "Caroline Drury Fitness"],
      ["0-DXJiceG-0", 0, "OPEX Fitness"]
    ],
    db_bench: [
      ["tdYLpdsY3Lw", 1, "Andrew Kwong (DeltaBolic)"],
      ["0CObq_SCSQc", 1, "Colossus Fitness"],
      ["SidmT09GXz8", 1, "Chris Schaum"],
      ["k2IDDkdho94", 1, "ArielYu_Fit"],
      ["VmB1G1K7v94", 0, "ScottHermanFitness"]
    ],
    db_bent_row: [
      ["6TSP1TRMUzs", 0, "ScottHermanFitness"],
      ["bwrTuA7M3J0", 0, "Rehab My Patient"],
      ["2MW94NxnGik", 0, "OriGym"],
      ["y65Lr_HD1js", 0, "Musqle"]
    ],
    db_bridge: [
      ["K4zsUnHchJ8", 0, "LLL Exercise Library"],
      ["1PRGMrkaOBM", 0, "Lean Physique Lab"],
      ["OUgsJ8-Vi0E", 0, "Airrosti Rehab Centers"],
      ["-NT8jrURSt0", 0, "Live Lean TV Daily Exercises"]
    ],
    db_calf: [
      ["C8gR_i25oI0", 1, "Girls Gone Strong | Women's Health & Fitness"],
      ["9Q8IkDNkmIY", 1, "Daily Gym Shorts"],
      ["hPA98_r-6e4", 0, "Horton Barbell"],
      ["ADIDoYt_ko4", 0, "OPEX Fitness"]
    ],
    db_crunch: [
      ["GnOtkztXWQs", 0, "Fitway - Workout Trainer"],
      ["43JfVzbmovE", 0, "Fitway - Workout Trainer"],
      ["UhRf7kzLAmc", 0, "Travis Tarrant"],
      ["inJYaEbtrkI", 0, "Henry Halse"]
    ],
    db_curl: [
      ["6q8a6B2Wcsw", 1, "walter M"],
      ["s2o08U6ot2U", 1, "Critical Bench Compound"],
      ["Wy2toPwle9o", 0, "Vytrix Fitness"],
      ["oZ7P1EHPkQw", 0, "GroundRep"]
    ],
    db_floor_fly: [
      ["fUWA_KAXKyQ", 1, "Total Body Training"],
      ["bgC53-J-6gA", 0, "PureGym"],
      ["LPxiXYW7kmo", 0, "Live Lean TV Daily Exercises"],
      ["f5EMDU6d9fY", 0, "fitlopedia"]
    ],
    db_floor_press: [
      ["jjlekYs1cfQ", 0, "OPEX Fitness"],
      ["HmKIFKDFwv8", 0, "aifitmate"],
      ["YLYyNgXP8_E", 0, "LivingFit"]
    ],
    db_floor_skull: [
      ["Dzko6yfu_2w", 0, "Movement Wins"],
      ["N5ImCU0mcpo", 0, "Movement As Medicine"],
      ["8ncEJDm7Cig", 0, "Lean Physique Lab"],
      ["XuvPA_KtSTo", 0, "Coach Nick Fitness"]
    ],
    db_fly: [
      ["eozdVDA78K0", 0, "ScottHermanFitness"],
      ["y_Z2LftZDvk", 0, "LIVESTRONG"],
      ["NntUG6mmIZg", 0, "MUSCLE COACH PT"],
      ["jPTCYP4h9bA", 0, "Strenivus"]
    ],
    db_lat_raise: [
      ["lMYs7FY8os4", 1, "Andrew Kwong (DeltaBolic)"],
      ["u7nDMMe0gQo", 1, "Forge Fitness"],
      ["3TsaTqMhfIs", 1, "Antwan Rarcus"],
      ["3VcKaXpzqRo", 0, "ScottHermanFitness"]
    ],
    db_lunge: [
      ["Q2k3kYbtOcI", 0, "OPEX Fitness"],
      ["QOVaHwm-Q6U", 0, "BowFlex"],
      ["1J-EAmFQ5Bo", 0, "Strong With Stef"],
      ["DkMHHY5jazs", 0, "B & Co. Health"]
    ],
    db_ohp: [
      ["k6tzKisR3NY", 1, "Andrew Kwong (DeltaBolic)"],
      ["OX6cipo5BRU", 1, "Gorilla Bum"],
      ["aWYcZTk3iG8", 1, "OcraMed Health"],
      ["-3_1O5emzrA", 1, "Silvana Catalano"],
      ["qEwKCR5JCog", 0, "ScottHermanFitness"]
    ],
    db_pullover: [
      ["AoX-yHRrKFw", 1, "Mike Dewar | J2FIT Strength & Conditioning"],
      ["WHkzYuY9Lz4", 1, "connor meyler"],
      ["QZlxP3evaOY", 0, "Hammer Fitness"],
      ["FK4rHfWKEac", 0, "Men's Health"]
    ],
    db_pushup: [
      ["mmUIXso8iVI", 0, "Steve Hoyles"],
      ["arcOjmLeq4s", 1, "VTS Performance"],
      ["cACttfjU_-E", 1, "Andrew Kwong (DeltaBolic)"]
    ],
    db_rdl: [
      ["QbbURJEUALw", 1, "Andrew Kwong (DeltaBolic)"],
      ["wqMYwk_-P14", 1, "CHRISTINA DORNER"],
      ["hQgFixeXdZo", 0, "Mike Dewar | J2FIT Strength & Conditioning"],
      ["t8xPdRb0gQs", 0, "Pro1 Training"]
    ],
    db_rev_curl: [
      ["kMlOyX_yYOY", 1, "Cory R Baumann"],
      ["_xCCJi25Ei8", 0, "Mike Dewar | J2FIT Strength & Conditioning"],
      ["DrT8iG3G8uk", 0, "Live Lean TV Daily Exercises"],
      ["hUA-fIpM7nA", 0, "OPEX Fitness"]
    ],
    db_rev_fly: [
      ["ttvfGg9d76c", 0, "ScottHermanFitness"],
      ["is-KyPOMqcY", 0, "FITASTIC"],
      ["Ibz2cgH-dRw", 0, "Fitness Mentors"],
      ["kFbx_KdzUKY", 0, "OriGym"]
    ],
    db_row: [
      ["2gBkXmUZJIA", 1, "Galaxia Planchez"],
      ["H8jf3DwlIlo", 1, "Charles_Vantor"],
      ["H127qnBvFrM", 1, "DilekFit"],
      ["-FTFQWK11Bo", 1, "Starfish Strength"],
      ["pYcpY20QaE8", 0, "ScottHermanFitness"]
    ],
    db_shrug: [
      ["rFsSeClGnNA", 1, "Andrew Kwong (DeltaBolic)"],
      ["cJRVVxmytaM", 0, "ScottHermanFitness"],
      ["xiLT85G_GuU", 0, "Mike Dewar | J2FIT Strength & Conditioning"],
      ["zrs4FLeF_-4", 0, "Hayden Steele"]
    ],
    db_squeeze_press: [
      ["-zPob0vWY4g", 0, "Testosterone Nation"],
      ["PMHbzfWcUyg", 0, "Testosterone Nation"],
      ["lXOA4PF2BZY", 0, "nychris19"],
      ["f7N_JpIOgOk", 0, "Train With Cuz"]
    ],
    deadlift: [
      ["8np3vKDBJfc", 1, "Jeremy Ethier"],
      ["ZaTM37cfiDs", 1, "Jeff Nippard"],
      ["cclUh49qOww", 0, "BELLS OF STEEL"],
      ["XxWcirHIwVo", 0, "Jeremy Ethier"]
    ],
    decline_crunch: [
      ["85XfyXcwwRY", 0, "Joshua David Taubes"],
      ["EtH_zD5_dgk", 0, "Fitway - Workout Trainer"],
      ["fnERlUHmsy4", 0, "Musqle"]
    ],
    dip_machine: [
      ["lda3EUz-hxU", 1, "Live Lean TV"],
      ["pMarNxAvHPc", 0, "Live Lean TV Daily Exercises"],
      ["ZbwR2zyENEY", 0, "Hammer Fitness"],
      ["Zg0tT27iYuY", 0, "Fitness Lab"]
    ],
    dips: [
      ["At12Z2rXBuI", 1, "Funk Roberts"],
      ["2z8JmcrW-As", 0, "Calisthenicmovement"],
      ["SAqfMbjFaPo", 0, "HOME WORKOUT STUDIO"],
      ["pVVp61tCPIs", 0, "FitNut"]
    ],
    ez_curl: [
      ["tMVou2Hv5R4", 1, "TOMMY GUNNZ Jr"],
      ["7lZ78fo-yUA", 1, "HW Motivation"],
      ["5NsFLGUf0Fo", 0, "Colossus Fitness"]
    ],
    ez_oh_ext: [
      ["8WCk0OH8F2A", 0, "Train With Cuz"],
      ["a_5Uylcu44A", 0, "Mathew Hawkes"],
      ["Wc82Pl4UNLs", 1, "Minku's 360 degree"],
      ["Mix9Vem_hQI", 0, "Joshua David Taubes"]
    ],
    ez_rev_curl: [
      ["4biCTQej6RQ", 1, "Power Train Sports and Fitness"],
      ["YUj1Ugej87c", 1, "Java | Trucking | Fitness"],
      ["f_s20YU9omw", 1, "Flexbullet Fit Plus"]
    ],
    face_pull: [
      ["I41wK3wTZlo", 1, "ArielYu_Fit"],
      ["rep-qVOkqgk", 0, "ScottHermanFitness"],
      ["03irpA4veHM", 0, "Mike Dewar | J2FIT Strength & Conditioning"]
    ],
    front_raise: [
      ["-t7fuZ0KhDA", 0, "ScottHermanFitness"],
      ["h-0BU7fQl68", 0, "Live Lean TV Daily Exercises"],
      ["qmFQTDYwpsg", 0, "Colossus Fitness"],
      ["ugPIPY7j-GM", 0, "MyTraining App"]
    ],
    goblet: [
      ["Vm6hr_YqElg", 1, "GYM Lover"],
      ["v11kHAdZZC8", 1, "Hit My Macros"],
      ["X5FHhI0ZQdE", 1, "DEYOFIT"],
      ["7-80HiXX1K8", 1, "Le Sweat"],
      ["MeIiIdhvXT4", 0, "ScottHermanFitness"]
    ],
    hack_squat: [
      ["50qv-TGb3Y8", 1, "John Jewett"],
      ["fl4PtdimZSk", 1, "KevTheTrainer"],
      ["bWOkwFXRmaM", 1, "White Lion Strong-Gym"]
    ],
    hammer_curl: [
      ["cGCbs0PNvW0", 1, "Human Kinetics"],
      ["NyW2fT2gQhM", 1, "CHRISTINA DORNER"],
      ["SGolzLoGutg", 1, "Kraken Exercise Library"],
      ["O4WPZKCyoZQ", 1, "Summit Performance Club"],
      ["zC3nLlEvin4", 0, "ScottHermanFitness"]
    ],
    hanging_knee: [
      ["IHOFHNWn0_M", 1, "Calixpert"],
      ["c8JWfZbQa8s", 1, "Grant Lofthouse"],
      ["v1lyh2uHJhM", 1, "Tim Thies"],
      ["Pr1ieGZ5atk", 0, "ATHLEAN-X™"]
    ],
    heel_goblet: [
      ["cSgc5W6xzVE", 1, "Pure Motion Fitness"],
      ["X-aOEaq0FCY", 1, "Dr. Allan Bacon"],
      ["NScK8dKS9R8", 1, "The BeFit Physio Method"],
      ["RGBhMRuYJ3Q", 1, "Thinking Clinically"]
    ],
    hip_thrust: [
      ["rneQGh3-72Q", 1, "Human Kinetics"],
      ["-GEVlyzVbcg", 1, "Mixed Fitness Arts"],
      ["UAzA6GGhUaw", 1, "Lean4ever_"],
      ["kVkXJNtPCx4", 1, "Margaux Alvarez"],
      ["LM8XHLYJoYs", 0, "Bret Contreras Glute Guy"]
    ],
    incline_bb: [
      ["98HWfiRonkE", 1, "Andrew Kwong (DeltaBolic)"],
      ["yR4igSlyORw", 1, "KC FITNESS"],
      ["cq-4gME3IFY", 1, "ScottHermanFitness"],
      ["DXgQF77M1cs", 1, "Jim Stoppani, PhD"]
    ],
    incline_curl: [
      ["uCUaRFlA9vE", 1, "Andrew Kwong (DeltaBolic)"],
      ["rAx_tf13V5k", 1, "Average To Jacked"],
      ["PAnypqTfEuU", 0, "Colossus Fitness"],
      ["soxrZlIl35U", 0, "ScottHermanFitness"]
    ],
    incline_db: [
      ["8fXfwG4ftaQ", 1, "Andrew Kwong (DeltaBolic)"],
      ["8iPEnn-ltC8", 0, "ScottHermanFitness"],
      ["OC7Qs_SAO2E", 0, "Jack Hanrahan Fitness"]
    ],
    incline_machine: [
      ["ocWA1FA6AkI", 1, "Gold's Gym Newburgh/Middletown"],
      ["LiDArz1R2NU", 0, "FIT.nl"]
    ],
    incline_pushup: [
      ["NR4gnnrHbiE", 1, "Calixpert"],
      ["cjSMg-tpMmY", 1, "The Coach Who Cares"],
      ["-9S9gdRwwak", 0, "Horton Barbell"],
      ["cfns5VDVVvk", 0, "Train With Adby - Personal Training Gym"]
    ],
    incline_skull: [
      ["zaodJ-F503w", 1, "JayCutlerTV"],
      ["oHodAqpFFDM", 1, "V Shred"],
      ["15ky98A1FqQ", 1, "Royal Walker"],
      ["En5lc5R4f5g", 0, "Joshua David Taubes"]
    ],
    incline_smith: [
      ["VXaBbUYMfIs", 1, "Andrew Kwong (DeltaBolic)"],
      ["-UDVvEm7rSE", 1, "Edward Chlela"],
      ["oe7N2GUzHIw", 0, "MyTraining App"]
    ],
    inverted_row: [
      ["VO-pt_XgFho", 1, "Colossus Fitness"],
      ["GdyhjXlxE-U", 0, "Colossus Fitness"],
      ["0AsxBmXeOIo", 0, "PureGym"],
      ["sHeLHRd_nCs", 0, "Athletic Insight"]
    ],
    kickback: [
      ["JUBH-Y91FLU", 1, "AsburyUPT2025"],
      ["6SS6K3lAwZ8", 0, "ScottHermanFitness"],
      ["Dw_d5JNS3uY", 0, "SARAH HARFIT"],
      ["O5hIp5d0nUI", 0, "AJTWT10"]
    ],
    kneeling_pulldown: [
      ["Sv6mYJw6Lmk", 0, "birdonfirefitnesspt"],
      ["J2ABLrXqpI0", 0, "Kempf Fitness Professional"],
      ["ewYi-0-ndvc", 0, "Pike Fitness"],
      ["56blbOF9JoE", 0, "HNL Movement | Optimizing Human Performance"]
    ],
    lat_wide: [
      ["02Qci1-0Aao", 1, "Average To Jacked"],
      ["m91P3wi6NKo", 1, "ArielYu_Fit"],
      ["mYctdC0nN6I", 1, "GymPanda"],
      ["yljCDi9bBk8", 1, "Julie Salter"],
      ["CAwf7n6Luuc", 0, "ScottHermanFitness"]
    ],
    leg_ext: [
      ["uM86QE59Tgc", 1, "Andrew Kwong (DeltaBolic)"],
      ["Tae3aeJe5Ks", 1, "Andrew Kwong (DeltaBolic)"],
      ["b9i5mXA_qsk", 1, "Andrew Kwong (DeltaBolic)"],
      ["YkIgulWcjos", 1, "MyFitCoach"],
      ["YyvSfVjQeL0", 0, "ScottHermanFitness"]
    ],
    leg_press: [
      ["3kOGlXz1VWI", 1, "Andrew Kwong (DeltaBolic)"],
      ["1PTD0mfKOQg", 1, "Andrew Kwong (DeltaBolic)"],
      ["iYUupjTuMEo", 1, "Coach Fearon"],
      ["IZxyjW7MPJQ", 0, "ScottHermanFitness"]
    ],
    lying_curl: [
      ["EnZZIaPCb8k", 1, "Andrew Kwong (DeltaBolic)"],
      ["GnQ4A2wUT68", 1, "KC FITNESS"],
      ["d6sg829PgNs", 1, "KevTheTrainer"],
      ["1Tq3QdYUuHs", 0, "ScottHermanFitness"]
    ],
    machine_lat_raise: [
      ["dTwa2piwU-A", 0, "Live Lean TV Daily Exercises"],
      ["IropE3iOk2c", 0, "FIT.nl"],
      ["uh1UO-ieTYQ", 0, "Vivian Ngo"],
      ["zet_tot8CrE", 0, "HW Motivation"]
    ],
    machine_ohp: [
      ["6v4nrRVySj0", 1, "Andrew Kwong (DeltaBolic)"],
      ["TX8Tv-6taF4", 1, "FITGET APP"]
    ],
    machine_press: [
      ["Qu7-ceCvq7w", 1, "Andrew Kwong (DeltaBolic)"],
      ["pLofEAcfsO8", 0, "FIT.nl"],
      ["MvA8__PUyzQ", 0, "Eoin Ring"],
      ["q8BvWzOCpyg", 0, "Jonathan DiLauri | Movement & Wellness."]
    ],
    machine_row: [
      ["Mlr-Lx-10HQ", 1, "Average To Jacked"],
      ["eZvrMlBqwVo", 1, "Titan Fitness"],
      ["lqW5XTNBVl4", 0, "BEN MIGHTY"]
    ],
    machine_thrust: [
      ["Azk9X-PQhgY", 1, "Colossus Fitness"],
      ["tztHvSLdXLA", 0, "Colossus Fitness"],
      ["_jPpHwTzGTs", 0, "Live Lean TV Daily Exercises"],
      ["UVucPKyQVLU", 0, "Keren Zumba"]
    ],
    nordic: [
      ["6KfQpXh4drY", 0, "Rehab My Patient"],
      ["NZ31eKoPeIo", 0, "Bret Contreras Glute Guy"],
      ["3-4pKUhkzoQ", 0, "Movement Project PT"],
      ["kFSnvwvc5ac", 0, "Citizen Athletics"]
    ],
    one_arm_cable_row: [
      ["yIvvQc2Z6uM", 1, "Andrew Kwong (DeltaBolic)"],
      ["GGd76507zio", 1, "Jim Stoppani, PhD"],
      ["6RJSGL19CRw", 1, "Go Run"],
      ["9EmEiq2WvkI", 1, "Kandie"]
    ],
    one_arm_oh_ext: [
      ["AYwg-h6LfM0", 0, "Live Lean TV Daily Exercises"],
      ["lUKXtm-i21U", 0, "OPEX Fitness"],
      ["bjXPpf5jQnw", 0, "Dr. Allan Bacon"],
      ["4Xql2I0yeUo", 0, "Adam Pow"]
    ],
    pec_deck: [
      ["ER1mkeRZu68", 0, "Nick Crawford Fitness Videos"],
      ["a9vQ_hwIksU", 1, "Andrew Kwong (DeltaBolic)"],
      ["XZg28DIf1oc", 1, "Andrew Kwong (DeltaBolic)"],
      ["CRroep849bU", 1, "Workouts for men over 40"],
      ["SEXf53Va-Rc", 1, "Alpha GYM"]
    ],
    pike_pushup: [
      ["shEnAXgc9y4", 1, "Calixpert"],
      ["RErqmNeRsQg", 1, "Inder"],
      ["rWnpH-RGdmA", 1, "The Bodyweight Process"],
      ["YHAQ3x19kOU", 1, "Andrew Alinda"]
    ],
    plank: [
      ["v25dawSzRTM", 1, "Jeremy Ethier"],
      ["oPgZR4jlZi4", 1, "Barefoot Strength"],
      ["pSHjTRCQxIw", 0, "ScottHermanFitness"]
    ],
    preacher: [
      ["WyAVZn6_PIY", 1, "Andrew Kwong (DeltaBolic)"],
      ["fIWP-FRFNU0", 0, "KAGED"],
      ["S4dDLfp3e8w", 1, "Andrew Kwong (DeltaBolic)"],
      ["dnJ1vNlhzHY", 1, "Max Euceda"]
    ],
    preacher_machine: [
      ["S4dDLfp3e8w", 1, "Andrew Kwong (DeltaBolic)"],
      ["WyAVZn6_PIY", 1, "Andrew Kwong (DeltaBolic)"],
      ["dnJ1vNlhzHY", 1, "Max Euceda"],
      ["g7hiWfUH6i8", 0, "Live Lean TV Daily Exercises"]
    ],
    pull_through: [
      ["v_L0e-SntSU", 1, "Colossus Fitness"],
      ["YO3v4zN5pks", 1, "Nancy Di Nino"],
      ["fbF4_pn_0xc", 0, "Live Lean TV Daily Exercises"],
      ["_u4gJO0ELhE", 0, "Onnit Academy"]
    ],
    pullup: [
      ["eDP_OOhMTZ4", 1, "Andrew Kwong (DeltaBolic)"],
      ["ZPG8OsHKXLw", 1, "Jeremy Ethier Shorts"],
      ["l6-aIZTbAR0", 1, "Summerfunfitness"],
      ["eGo4IYlbE5g", 0, "Calisthenicmovement"]
    ],
    pushdown: [
      ["1FoWlRS2Edc", 1, "Andrew Kwong (DeltaBolic)"],
      ["-PqzEk57xiw", 1, "Andrew Kwong (DeltaBolic)"],
      ["nt2DDxafA30", 1, "KC FITNESS"],
      ["aHfbuBf1TJk", 1, "KevTheTrainer"],
      ["2-LAMcpzODU", 0, "ScottHermanFitness"]
    ],
    pushup: [
      ["14D-2c9kvVw", 1, "ATHLEAN-X™"],
      ["89JyUJvr0WY", 1, "KC FITNESS"],
      ["ba8tr1NzwXU", 1, "SaturnoMovement"],
      ["xyBTdZglfrY", 1, "Muscle & Fuel"],
      ["IODxDxX7oi4", 0, "Calisthenicmovement"]
    ],
    rev_fly_machine: [
      ["H5UxZFl0lgk", 1, "Andrew Kwong (DeltaBolic)"],
      ["3tZWz7cKwK4", 1, "Colossus Fitness"],
      ["rDdSHespnyc", 1, "Gold's Gym Newburgh/Middletown"]
    ],
    rope_hammer: [
      ["PtcAWVsCaOc", 1, "Stelios Mixail - Fitness Hub"],
      ["Tbudy9obAhc", 1, "fitMan"],
      ["vsarApmqJmo", 0, "Bodybuilding.com"],
      ["INvLA0abJ-8", 1, "John Jewett"]
    ],
    russian_twist: [
      ["VaE0lMWxUR0", 1, "Vie Athletics"],
      ["JX9DIgTvaIo", 1, "Born To Be PT"],
      ["wkD8rjkodUI", 0, "Howcast"],
      ["ecuotczsM_8", 0, "Fitway - Workout Trainer"]
    ],
    seated_curl: [
      ["pasQYajR_eI", 1, "KevTheTrainer"],
      ["I78gPL0aHlA", 1, "REPVEX FITNESS"],
      ["iIyGOUwO6vc", 1, "LooL Fit"],
      ["Pbi99MTssDA", 1, "Cris Edmonds TV"],
      ["T1Z4_X6EOIQ", 1, "Andrew Kwong (DeltaBolic)"]
    ],
    single_leg_thrust: [
      ["mz269xXnLQ4", 1, "Mike Dewar | J2FIT Strength & Conditioning"],
      ["9eTO67ydcrY", 0, "Live Lean TV Daily Exercises"],
      ["zDDYguoMJTQ", 0, "Tim Liu Fitness"],
      ["GoqoWSAiOsA", 0, "ashleybordenfitness"]
    ],
    skull: [
      ["RetiLFQobXU", 1, "Andrew Kwong (DeltaBolic)"],
      ["CJaiES0fe6E", 1, "JayCutlerTV"],
      ["ZY7HEE_A-ns", 1, "Clench Fitness"],
      ["d_KZxkY_0cM", 0, "ScottHermanFitness"]
    ],
    split_squat: [
      ["Ca9P1Te6vvA", 0, "Horton Barbell"],
      ["Wcmg-3iHwjQ", 0, "OPEX Fitness"],
      ["5VG4UnfA7Bk", 0, "Steev"],
      ["KynErtGwD2M", 0, "Pinnacle Health Club"]
    ],
    squat: [
      ["dW3zj79xfrc", 1, "Andrew Kwong (DeltaBolic)"],
      ["urdUx2QvhvA", 1, "nutritioneering"],
      ["8y_6tN6wvZM", 1, "Princeton Longevity Center"],
      ["SW_C1A-rejs", 0, "ScottHermanFitness"]
    ],
    straight_arm: [
      ["lnec6DdscJU", 1, "Andrew Kwong (DeltaBolic)"],
      ["zECTZHrvuMg", 1, "Andrew Kwong (DeltaBolic)"],
      ["JJ_yDXraQD0", 1, "KC FITNESS"],
      ["NzRFNQ929Xo", 1, "KC FITNESS"]
    ],
    sumo_squat: [
      ["bRCjBCtBGIo", 1, "Andrew Kwong (DeltaBolic)"],
      ["vBA3vyOxJv0", 0, "OPEX Fitness"],
      ["4WaIrqiwc8Y", 0, "Lean Physique Lab"],
      ["ERZyI58nDas", 0, "BACK2BASICS"]
    ],
    tbar: [
      ["A0at3sCMsII", 0, "Colossus Fitness"],
      ["j3Igk5nyZE4", 0, "ScottHermanFitness"],
      ["hYo72r8Ivso", 0, "PureGym"],
      ["TJFpjnb5cIY", 1, "Andrew Kwong (DeltaBolic)"]
    ],
    two_hand_oh_ext: [
      ["YbX7Wd8jQ-Q", 0, "ScottHermanFitness"],
      ["a9oPnZReIRE", 0, "OPEX Fitness"],
      ["hArsBCYwlIY", 0, "FITASTIC"],
      ["PdiLVvWQkMA", 0, "DeadFit"]
    ],
    underhand_pulldown: [
      ["5YC67yVpBGE", 1, "Average To Jacked"],
      ["Sq2xUf3f53k", 1, "Pure Motion Fitness"],
      ["UfVOYiYAc_U", 1, "Hazzytrainer"],
      ["0bNCA0DcOTY", 1, "Endurance Hour with Dave Erickson"]
    ],
    wall_sit: [
      ["B7mY8a1eYIQ", 1, "Healthy Wealthy Life Hack Picks"],
      ["D0kZGdSC-Uk", 1, "Stretch Therapy & Wellness | Melanie RMT"],
      ["HejtqoiwEko", 1, "DietOwl"],
      ["rADSuFlr1gE", 1, "Northern Nevada Chiropractic"]
    ],
    /* Stretch & Breathe (calm.js) */
    seat_catcow: [
      ["kAI6e3pH4pE", 1, "Dr. Jessica Lofgren"],
      ["LDQDZZxJ78M", 1, "The BeFit Physio Method"],
      ["rKyYyQXD5JY", 1, "Upside Down Physio"],
      ["ab40Gphamag", 0, "Family Chiropractic & Physiotherapy Centre"],
      ["Xq3nUS-Y2q4", 0, "Roswell Park Comprehensive Cancer Center"]
    ],
    seat_twist: [
      ["Tso0pKr3h-U", 1, "Crossover Physical Therapy"],
      ["6sX0UWDQ7Lc", 1, "Enhance Physiotherapy"],
      ["QOnR-NCHL0w", 1, "Aubin Grove, Kwinana & Harrisdale Physiotherapy"],
      ["fBQ1nMmf3b0", 0, "AskDoctorJo"],
      ["k_z4wVHX9Kw", 0, "Cornerstone Rehab"]
    ],
    chest_clasp: [
      ["crnw1IKWNZY", 1, "St. Peter's Health"],
      ["bbhQYh-Dfm4", 1, "Bob & Brad Clips"],
      ["2kx8BdPtONY", 1, "Body By Dre"],
      ["EswbusODZ7o", 0, "LIVESTRONG"],
      ["JOLHu9rI2vY", 0, "Lift Clinic"]
    ],
    blade_squeeze: [
      ["ofzTUnnf0SQ", 1, "BJM Health"],
      ["crvqDfkIihI", 1, "Hope Physical Therapy and Aquatics"],
      ["DUBSmGC0UA4", 1, "Dr. Sam Ritz | Ritz Wellness"],
      ["ouRhQE2iOI8", 0, "AskDoctorJo"],
      ["hJffqKmfnfA", 0, "Canadian Chiropractic Guideline Initiative (CCGI)"]
    ],
    seat_fig4: [
      ["suSIUboTlhE", 1, "BEYOND Physical Therapy"],
      ["7oxdxeRmNbw", 1, "Girls Gone Strong | Women's Health & Fitness"],
      ["4dV8QUFXiQ4", 1, "JAG Physical Therapy"],
      ["vscW6Ai4MZs", 0, "E3 Rehab Exercise Library"],
      ["sJvRbQawUps", 0, "Northwell Health"]
    ],
    seat_ham: [
      ["DdmXs6m8ut0", 1, "Boulder Sports Clinic"],
      ["aJvfeuu71gw", 1, "Hope Physical Therapy and Aquatics"],
      ["tHwS7uSfNHo", 1, "Bob & Brad"],
      ["u55F2jOzBVI", 0, "MassGeneralHospital"],
      ["P3rK-zhrUwg", 0, "OrthoIndy"]
    ],
    kneel_hip: [
      ["ktgtEWGhFd8", 1, "Gerardi Performance"],
      ["ZQXGUfGmgKc", 1, "Dr. Kristie Ennis"],
      ["7lGIfjasuNo", 1, "Good Living Medical Centre"],
      ["34SlL-PPCWQ", 0, "MGHOrthopaedics"],
      ["DXuStgWuJV8", 0, "Bupa Health"]
    ],
    back_bend: [
      ["gPZKE1Um8-Q", 1, "BEYOND Physical Therapy"],
      ["MCuFg58jW3A", 1, "Rehab Hero"],
      ["WnG1Ey7kE3w", 1, "The Musculoskeletal Clinic"],
      ["TpIL3IvBk8k", 0, "Baptist Health"],
      ["B2JbQVc7yOA", 0, "Hospital for Special Surgery"]
    ],
    chin_tuck: [
      ["Lsjx3NIfJLo", 1, "Nuffield Health The Holly Hospital"],
      ["HBjR_xEYd-4", 1, "Bob & Brad Clips"],
      ["kw0WjpBgeuY", 1, "Restore Plus Physical Therapy"],
      ["zBYpkBratE0", 1, "Evolve Physical Therapy"],
      ["7rnlAVhAK-8", 0, "AskDoctorJo"]
    ],
    neck_side: [
      ["7FTjJ2DZzXI", 1, "Rise Performance and Physical Therapy"],
      ["Kvqlsyo28N8", 1, "Rehab Hero"],
      ["JfitY5VAC7k", 1, "The Michanic Shop Physical Therapy"],
      ["-r0eoFS7_5Q", 0, "AskDoctorJo"],
      ["z4jptepVuq4", 0, "EmergeOrtho-Triangle Region"]
    ],
    neck_levator: [
      ["3h0jsXcRT94", 1, "Rehab Hero"],
      ["QwpvWr0tySc", 1, "Restore Plus Physical Therapy"],
      ["avVC-10i5WE", 1, "Head to Toh Physical Therapy"],
      ["GSoXPJRnR6E", 0, "AskDoctorJo"],
      ["J1HOO3scStQ", 0, "Medbridge"]
    ],
    neck_turn: [
      ["gNaGFA2-oOQ", 1, "Gear Up Physical Therapy and Wellness"],
      ["LAoyBV4bgUo", 1, "Fitness Pain Free"],
      ["BPQIGjY6DA0", 1, "Aubin Grove, Kwinana & Harrisdale Physiotherapy"],
      ["PruXF-NE2zI", 0, "AskDoctorJo"],
      ["dVjexqdvWqk", 0, "KTPH"]
    ],
    shoulder_roll: [
      ["wVXK4DUoSj8", 1, "Cleveland Clinic"],
      ["A7kgx8gGmPA", 1, "St. Peter's Health"],
      ["FjUGY27Ze9A", 1, "Seawise Osteopaths"],
      ["X7NtgY9kCCM", 0, "Rehab My Patient"],
      ["XbzY45Z5DE8", 0, "Vive Health"]
    ],
    skull_rub: [
      ["AXwHA_1O0UA", 1, "Aware Health"],
      ["nPZo1HpDFTw", 1, "Dr. Joe Damiani, PT, DPT"],
      ["WmKv5GUiV-o", 1, "MyFamily Physio"],
      ["Hw2e2lm2yyI", 1, "NEXT LEVEL Regenerative Physical Therapy"],
      ["viPTrRyZ1l4", 0, "Back2Balance"]
    ],
    temple_rub: [
      ["7pZ62Bcvygs", 1, "PhysioFit&Health"],
      ["QMQJDc2ORJU", 1, "Dr. Joe Damiani, PT, DPT"],
      ["GAn2gthdpZc", 1, "Resolve Wellness"],
      ["CFq88pmBaYo", 0, "Rehab My Patient"],
      ["aMTtbmFvgpM", 0, "Elite Performance Institute"]
    ],
    belly_breath: [
      ["v0Yj9HjgR64", 1, "Michelle Kenway"],
      ["nmUr_pA4BCQ", 1, "Caroline Packard DPT"],
      ["pOHzUv_qf14", 1, "Solstice Physiotherapy"],
      ["6YB0pv3iv0g", 0, "Rehab My Patient"],
      ["vMjTJf4-xz0", 0, "MassGeneralHospital"]
    ],
    even_breath: [
      ["QL10HuSec1Y", 1, "Pocket Breath Coach - Luke Horton"],
      ["WyDP3EwGnSA", 1, "Calmer Mind Studio"],
      ["qMHCZSNrFTA", 1, "Dan Brulé"],
      ["982In66Kic8", 0, "Pocket Breath Coach - Luke Horton"],
      ["dPkpW5lqL3E", 0, "Neil Tranter | The Buteyko Method"]
    ],
    box_breath: [
      ["T0lbBR2XLpk", 1, "Headspace"],
      ["FWYkom7Enf8", 1, "Young Scot"],
      ["cPJJab_QV5w", 1, "Live Lean TV"],
      ["n6RbW2LtdFs", 0, "Dr. Lisa Belanger"],
      ["bF_1ZiFta-E", 0, "UAB Student Affairs"]
    ],
    breath_478: [
      ["OVJ3MwU1SFQ", 1, "Tim Ferriss"],
      ["7tuBJHRPgp4", 1, "Andrew Weil, M.D."],
      ["799TQAVJ0eI", 1, "Recovery.com"],
      ["qV3hccsqqKM", 0, "AskDoctorJo"],
      ["YRPh_GaiL8s", 0, "Andrew Weil, M.D."]
    ],
    sigh_breath: [
      ["JPsROKlUpIw", 1, "Live Lean TV"],
      ["uOUIUEjTWbQ", 1, "Dr. John Kruse"],
      ["yhmGvXs4lrw", 1, "Madefor"],
      ["4fZ2CEyh8y4", 0, "Reveri: Relief in Minutes"],
      ["rBdhqBGqiMc", 0, "Andrew Huberman"]
    ],
    pursed_breath: [
      ["v8F1khI5e4A", 1, "OT Bay Area"],
      ["Dr9o-7WfJ8k", 1, "The Rehab Portal"],
      ["LvvafZlo_t4", 1, "Breathe Better with Elizabeth"],
      ["7kpJ0QlRss4", 0, "American Lung Association"],
      ["_2l5UB__A7M", 0, "Canadian Lung Association"]
    ],
    /* Running (run.js) */
    run_brisk: [
      ["6npfAyxTejg", 1, "Human Kinetics"],
      ["q3JYT_jKs7Y", 0, "SIKANA English"],
      ["lrhkfx2sWVU", 0, "SIKANA English"],
      ["biI6dSwbatM", 0, "SIKANA English"],
      ["gknH0pQwohc", 0, "LIVESTRONG"]
    ],
    run_walk: [
      ["hCQUlWPYd80", 1, "Jeff Galloway"],
      ["EaC-NYUHb-s", 1, "Healthy Mom Maggie"],
      ["YeZZ0lYwu-Y", 1, "The Old Ultra Runner"],
      ["IzyNWr1ZJWU", 0, "Fleet Feet"],
      ["b-3_HeDERlQ", 0, "Global Triathlon Network"]
    ],
    run_steady: [
      ["X1mFWvpfTXQ", 1, "Nick Flintness"],
      ["KxjWBtOdInk", 1, "Prime Training"],
      ["vB0op-TSn_w", 1, "r4ucoaching"],
      ["zX_TbrKjESU", 0, "The Running Channel"],
      ["IycZvGlnzY8", 0, "The Run Experience"]
    ],
    run_quick: [
      ["INZZA198yt0", 1, "Russel"],
      ["6oJsSZi4aPU", 1, "Lee Grantham"],
      ["GLkKykdMgQc", 0, "SIKANA English"],
      ["KMf1pilGFac", 0, "The Running Channel"],
      ["_IZ5_ks-tOc", 0, "RunArnoRun"]
    ],
    run_form: [
      ["gkTg1nGSQpE", 1, "Find Your Stride"],
      ["M9U9pk6yOIU", 1, "Personal Trainer"],
      ["kM4Nk23JGy0", 1, "Chari Hawkins"],
      ["brFHyOtTwH4", 0, "Global Triathlon Network"],
      ["sScNDZu2MWk", 0, "James Dunne"]
    ],
    run_recovery: [
      ["SBbT3qtp9vg", 1, "Lee Grantham"],
      ["f3U2o9HVaTQ", 1, "Russel"],
      ["dI8XIaFw3XM", 1, "Matthew Choi"],
      ["25anI0tacE0", 0, "The Running Channel"],
      ["LU869IX1gyM", 0, "Lee Grantham"]
    ],
    run_long: [
      ["FxyL0x6wxhw", 1, "Jeremy Miller"],
      ["B81KuSfJL0U", 1, "CADENZ Running Music"],
      ["M6vajNWFmdU", 0, "Marathon Handbook"],
      ["VRimgg7hc1k", 0, "Stephen Scullion - Olympic marathoner"],
      ["IbxzpmWpo9M", 0, "The Run Experience"]
    ],
    run_first10k: [
      ["_p3twckDcgE", 1, "Jacinta Robinson"],
      ["gzoSLUrcR9E", 1, "Start Training at 26weeksai"],
      ["2j1m3vE6S0M", 0, "Global Triathlon Network"],
      ["c-BBROryCU0", 0, "The Running Channel"],
      ["reRvO3r_Jpg", 0, "Global Triathlon Network"]
    ],
    run_tempo: [
      ["OjRlt9VoR9E", 1, "Global Triathlon Network"],
      ["dah3c7vFsoo", 1, "Run Explained"],
      ["Y9EeHJJZJqQ", 1, "Russel"],
      ["k5vqiyry2z8", 0, "Global Triathlon Network"],
      ["Lf93FlcqMu0", 0, "The Running Channel"]
    ],
    run_intervals: [
      ["inZv9bj7KKQ", 1, "NANDOFITLAB"],
      ["V8u_llDIJSQ", 1, "Lee Grantham"],
      ["TiL_Z4XB-lo", 1, "Dylan Marshall"],
      ["O78pemR9xdM", 0, "SIKANA English"],
      ["KWB62FfmpBI", 0, "Global Triathlon Network"]
    ],
    run_hills: [
      ["rde-QFFjJUE", 1, "The Running Channel"],
      ["eppOyZw0qI0", 1, "Will McMorran"],
      ["afvcZEgF9M0", 1, "The Run Experience"],
      ["fPfr5V8gmF4", 0, "Global Triathlon Network"],
      ["6OwwCVSeN8o", 0, "Ben Parkes"]
    ],
    run_strides: [
      ["NDJVldba9n0", 1, "Health & High Performance"],
      ["-bJx4RpPHiA", 1, "Russel"],
      ["7VdIRh9QFfQ", 1, "Slow Fast Run"],
      ["IeZS646X44M", 0, "StrengthRunning"],
      ["1i2ZPpXtuOk", 0, "The Run Experience"]
    ],
    run_race: [
      ["CVqLAc_SU6I", 1, "Greg Pearson"],
      ["uq1Gr3XiEA8", 1, "Scott Singleton"],
      ["PLjUizQlXLI", 1, "Will McMorran"],
      ["5YQQHqwxYzs", 0, "The Run Experience"],
      ["h7vM7fWW9Uo", 0, "This Messy Happy"]
    ],
    run_march: [
      ["98I8rynMBqM", 1, "Lyfestyle Athletics"],
      ["u-6VgmcoBSk", 1, "Aiden Harvey"],
      ["v8nBsa71t1Y", 1, "Joseph Bonini"],
      ["gkf4699YjQA", 0, "Trackwired"],
      ["2FgmKuOvKFs", 0, "Jason Curtis"]
    ],
    run_knees: [
      ["d9kQK5Ds0wo", 1, "Chari Hawkins"],
      ["SzLcJQGtg0U", 1, "Lyfestyle Athletics"],
      ["LJMrXG_vPQ8", 1, "Lyfestyle Athletics"],
      ["VKc58tjEVfs", 0, "StrengthRunning"],
      ["s8zpf5a7pGY", 0, "Let's Get Running"]
    ],
    run_heels: [
      ["JreIzPt1_Wc", 1, "Tri Fitness Store, Training and Events"],
      ["rWjr4HKsfII", 1, "Tina Muir (Running For Real"],
      ["nuRLTpz85-E", 1, "Mike SEALINE"],
      ["kRR1i9btd_w", 0, "StrengthRunning"],
      ["MmMejnYu1Uw", 0, "Health & High Performance"]
    ],
    run_treadmill: [
      ["zeS4qu6bXy4", 1, "Chari Hawkins"],
      ["VAf08o0vsC4", 1, "Saucony"],
      ["UIyZUHq2UdU", 1, "TylerPath"],
      ["FoxMGieAKUU", 0, "Global Triathlon Network"],
      ["K6I24WgiiPw", 0, "Well+Good"]
    ],
    run_incline: [
      ["XBOX7qPKrIs", 1, "CU Anschutz Health and Wellness Center"],
      ["w_tl0akL6-U", 1, "SK Supergym"],
      ["y_CoBECEdNA", 1, "DilekFit"],
      ["9ccVxEvWtpA", 0, "VIVEHealthandFitness"],
      ["NAsObfFJXvE", 0, "Live Lean TV Daily Exercises"]
    ],
    run_bike: [
      ["6Xp-d7daua0", 1, "trainwell"],
      ["J6csALpOY30", 1, "QubeCore Sports & Rehab"],
      ["ew7MLq_-uuY", 1, "US Fitness Products"],
      ["fW-gDFOLaCk", 0, "Live Lean TV Daily Exercises"],
      ["jhPqTyejY_0", 0, "Sunny Health & Fitness"]
    ]
  };

  G.CLIP_OF = {
    /* 7-Day Gym */
    incline_press: "incline_bb", "incline_press~0": "incline_db", "incline_press~1": "incline_smith", "incline_press~2": "incline_machine",
    wide_pulldown: "lat_wide", "wide_pulldown~0": "pullup", "wide_pulldown~1": "straight_arm", "wide_pulldown~2": "band_pulldown",
    db_row: "db_row", "db_row~0": "csr_db", "db_row~1": "cable_row", "db_row~2": "inverted_row",
    cable_side_raise: "cable_lat_raise", "cable_side_raise~0": "db_lat_raise", "cable_side_raise~1": "machine_lat_raise", "cable_side_raise~2": "band_lat_raise",
    incline_db_curl: "incline_curl", "incline_db_curl~0": "bayesian", "incline_db_curl~1": "db_curl", "incline_db_curl~2": "ez_curl",
    cable_pushdown: "pushdown", "cable_pushdown~0": "dip_machine", "cable_pushdown~1": "kickback", "cable_pushdown~2": "close_pushup",
    cable_reverse_curl: "cable_rev_curl", "cable_reverse_curl~0": "ez_rev_curl", "cable_reverse_curl~1": "db_rev_curl", "cable_reverse_curl~2": "rope_hammer",
    overhead_ext: "one_arm_oh_ext", "overhead_ext~0": "cable_oh_ext", "overhead_ext~1": "two_hand_oh_ext", "overhead_ext~2": "ez_oh_ext",
    db_overhead_press: "db_ohp", "db_overhead_press~0": "machine_ohp", "db_overhead_press~1": "bb_ohp", "db_overhead_press~2": "pike_pushup",
    db_side_raise: "db_lat_raise", "db_side_raise~0": "cable_lat_raise", "db_side_raise~1": "machine_lat_raise", "db_side_raise~2": "band_lat_raise",
    machine_reverse_fly: "rev_fly_machine", "machine_reverse_fly~0": "db_rev_fly", "machine_reverse_fly~1": "cable_rev_fly", "machine_reverse_fly~2": "face_pull",
    cable_crunch: "cable_crunch", "cable_crunch~0": "ab_machine", "cable_crunch~1": "decline_crunch", "cable_crunch~2": "hanging_knee",
    barbell_row: "bb_row", "barbell_row~0": "tbar", "barbell_row~1": "machine_row", "barbell_row~2": "db_bent_row",
    close_pulldown: "close_pulldown", "close_pulldown~0": "chinup", "close_pulldown~1": "underhand_pulldown", "close_pulldown~2": "kneeling_pulldown",
    seated_row: "one_arm_cable_row", "seated_row~0": "db_row", "seated_row~1": "machine_row", "seated_row~2": "band_row",
    barbell_shrug: "bb_shrug", "barbell_shrug~0": "db_shrug", "barbell_shrug~1": "bb_shrug", "barbell_shrug~2": "cable_shrug",
    push_up: "pushup", "push_up~0": "incline_pushup", "push_up~1": "db_bench", "push_up~2": "machine_press",
    machine_fly: "pec_deck", "machine_fly~0": "cable_fly_1", "machine_fly~1": "db_fly", "machine_fly~2": "band_fly",
    hammer_curl: "hammer_curl", "hammer_curl~0": "rope_hammer", "hammer_curl~1": "cross_hammer", "hammer_curl~2": "band_hammer",
    skullcrusher: "incline_skull", "skullcrusher~0": "skull", "skullcrusher~1": "cgbp", "skullcrusher~2": "dips",
    cable_curl: "cable_curl", "cable_curl~0": "bb_curl", "cable_curl~1": "preacher_machine", "cable_curl~2": "band_curl",
    leg_press: "leg_press", "leg_press~0": "hack_squat", "leg_press~1": "squat", "leg_press~2": "goblet",
    db_rdl: "db_rdl", "db_rdl~0": "bb_rdl", "db_rdl~1": "back_ext", "db_rdl~2": "pull_through",
    hip_thrust: "hip_thrust", "hip_thrust~0": "machine_thrust", "hip_thrust~1": "db_bridge", "hip_thrust~2": "single_leg_thrust",
    leg_extension: "leg_ext", "leg_extension~0": "heel_goblet", "leg_extension~1": "bulgarian", "leg_extension~2": "wall_sit",
    leg_curl: "lying_curl", "leg_curl~0": "seated_curl", "leg_curl~1": "ball_curl", "leg_curl~2": "nordic",
    calf_raise: "calf_standing", "calf_raise~0": "calf_legpress", "calf_raise~1": "calf_single", "calf_raise~2": "calf_seated",
    /* 6-Day Gym and Dumbbells Only */
    bench_press: "bench", incline_db_press: "incline_db", cable_crossover: "cable_cross", chest_dip: "chest_dip", db_floor_press: "db_floor_press", db_squeeze_press: "db_squeeze_press", db_floor_fly: "db_floor_fly", db_push_up: "db_pushup",
    deadlift: "deadlift", pull_up: "pullup", seated_cable_row: "cable_row", straight_arm_pulldown: "straight_arm", bent_db_row: "db_bent_row", one_arm_row: "db_row", db_pullover: "db_pullover", db_shrug: "db_shrug",
    back_squat: "squat", db_lunge: "db_lunge", barbell_rdl: "bb_rdl", seated_calf: "calf_seated", goblet_squat: "goblet", db_glute_bridge: "db_bridge", db_calf_raise: "db_calf", sumo_squat: "sumo_squat", split_squat: "split_squat",
    barbell_ohp: "bb_ohp", arnold_press: "arnold", face_pull: "face_pull", front_raise: "front_raise", reverse_fly: "db_rev_fly",
    barbell_curl: "bb_curl", close_grip_bench: "cgbp", flat_skullcrusher: "skull", preacher_curl: "preacher", db_curl: "db_curl", two_hand_ext: "two_hand_oh_ext", db_floor_skull: "db_floor_skull", db_kickback: "kickback",
    hanging_knee_raise: "hanging_knee", db_crunch: "db_crunch", russian_twist: "russian_twist", plank: "plank",
    reverse_pec_deck: "rev_fly_machine", chair_push_up: "incline_pushup", chair_bulgarian: "bulgarian", sofa_hip_thrust: "single_leg_thrust",
    /* Stretch & Breathe */
    seat_catcow: "seat_catcow", seat_twist: "seat_twist", chest_clasp: "chest_clasp", blade_squeeze: "blade_squeeze", seat_fig4: "seat_fig4", seat_ham: "seat_ham", kneel_hip: "kneel_hip", back_bend: "back_bend",
    chin_tuck: "chin_tuck", neck_side: "neck_side", neck_levator: "neck_levator", neck_turn: "neck_turn", shoulder_roll: "shoulder_roll", skull_rub: "skull_rub", temple_rub: "temple_rub",
    belly_breath: "belly_breath", even_breath: "even_breath", box_breath: "box_breath", breath_478: "breath_478", sigh_breath: "sigh_breath", pursed_breath: "pursed_breath",
    /* Running */
    brisk_walk: "run_brisk", run_walk: "run_walk", steady_run: "run_steady", quick_run: "run_quick", easy_run: "run_form", recovery_run: "run_recovery", long_run: "run_long", first_10k: "run_first10k",
    tempo_run: "run_tempo", fast_run: "run_intervals", hill_run: "run_hills", stride_run: "run_strides", race_run: "run_race",
    drill_march: "run_march", drill_knees: "run_knees", drill_heels: "run_heels", treadmill_run: "run_treadmill", incline_walk: "run_incline", bike_ride: "run_bike"
  };

  G.clipsFor = function (id) { return G.CLIPS[G.CLIP_OF[id]] || []; };
})();
