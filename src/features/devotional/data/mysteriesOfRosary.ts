export type RosaryDecade = {
  number: number;
  mystery: string;
  image: number;
  scripture: string;
  scriptureRef: string;
  reflection: string;
  fruit: string; // spiritual fruit of the decade
};

export type RosarySet = {
  id: string;
  title: string;
  subtitle: string;
  icon: string; // Ionicons name
  color: string;
  days: string; // traditional days prayed
  decades: RosaryDecade[];
};

export const ROSARY_COVER = require('../../../assets/Rosary/rosary-cover.png');

export const ROSARY_SETS: RosarySet[] = [
  {
    id: 'joyful',
    title: 'Joyful Mysteries',
    subtitle: 'The Incarnation and Early Life of Christ',
    icon: 'sunny-outline',
    color: '#E8C46A',
    days: 'Monday & Saturday',
    decades: [
      {
        number: 1,
        image: require('../../../assets/Rosary/joyful-1-annunciation.png'),
        mystery: 'The Annunciation',
        scripture:
          '"Behold, you will conceive in your womb and bear a son, and you shall call his name Jesus."',
        scriptureRef: 'Luke 1:31',
        reflection:
          'Gabriel appears to Mary and announces that she has been chosen to bear the Son of God. Her response — "Let it be done to me according to your word" — is the model of all faithful surrender. What is God asking of you today that requires a yes?',
        fruit: 'Humility',
      },
      {
        number: 2,
        image: require('../../../assets/Rosary/joyful-2-visitation.png'),
        mystery: 'The Visitation',
        scripture:
          '"When Elizabeth heard the greeting of Mary, the baby leaped in her womb."',
        scriptureRef: 'Luke 1:41',
        reflection:
          'Mary travels in haste to serve her elderly cousin Elizabeth. The moment she arrives, John the Baptist leaps for joy in his mother\'s womb, recognizing the Lord. Even before birth, Jesus brings joy. When we carry Christ within us, his presence transforms those we meet.',
        fruit: 'Charity toward others',
      },
      {
        number: 3,
        image: require('../../../assets/Rosary/joyful-3-nativity.png'),
        mystery: 'The Nativity',
        scripture:
          '"She gave birth to her firstborn son and wrapped him in swaddling cloths."',
        scriptureRef: 'Luke 2:7',
        reflection:
          'God chooses a stable, a manger, shepherds and animals for the most important birth in history. The King of Kings is born in poverty. This mystery dismantles every human pretension and invites us to find the sacred in the small and the humble.',
        fruit: 'Poverty of spirit, detachment from material things',
      },
      {
        number: 4,
        image: require('../../../assets/Rosary/joyful-4-presentation.png'),
        mystery: 'The Presentation in the Temple',
        scripture:
          '"He took him up in his arms and blessed God and said, "Lord, now let your servant depart in peace."',
        scriptureRef: 'Luke 2:28-29',
        reflection:
          'Mary and Joseph present Jesus in the Temple, fulfilling the law. Simeon, who had waited a lifetime, finally holds the Messiah. His song — the Nunc Dimittis — is a prayer of peaceful fulfilment. What are we still waiting for God to fulfil?',
        fruit: 'Obedience and conformity to God\'s will',
      },
      {
        number: 5,
        image: require('../../../assets/Rosary/joyful-5-finding-in-temple.png'),
        mystery: 'The Finding of Jesus in the Temple',
        scripture:
          '"Did you not know that I must be in my Father\'s house?"',
        scriptureRef: 'Luke 2:49',
        reflection:
          'After three days of searching in sorrow, Mary and Joseph find the twelve-year-old Jesus calmly teaching in the Temple. His words sting gently: "Did you not know?" When we lose our sense of God\'s presence, the Temple — prayer, scripture, sacrament — is where he can be found.',
        fruit: 'Zeal for the things of God',
      },
    ],
  },
  {
    id: 'luminous',
    title: 'Luminous Mysteries',
    subtitle: 'The Public Ministry of Christ',
    icon: 'flashlight-outline',
    color: '#7EC8E3',
    days: 'Thursday',
    decades: [
      {
        number: 1,
        image: require('../../../assets/Rosary/luminous-1-baptism.png'),
        mystery: 'The Baptism of Jesus in the Jordan',
        scripture:
          '"You are my beloved Son; with you I am well pleased."',
        scriptureRef: 'Luke 3:22',
        reflection:
          'The voice of the Father and the descent of the Spirit: at the Jordan, the Trinity is revealed in full. Jesus, who has no sin, accepts baptism in solidarity with sinners. At our own baptism, the same voice was spoken over us: beloved.',
        fruit: 'Openness to the Holy Spirit',
      },
      {
        number: 2,
        image: require('../../../assets/Rosary/luminous-2-wedding-at-cana.png'),
        mystery: 'The Wedding at Cana',
        scripture:
          '"Do whatever he tells you."',
        scriptureRef: 'John 2:5',
        reflection:
          'Mary notices the problem before anyone asks for help and brings it to her Son. His first public miracle is performed at a wedding — a celebration of love. Mary\'s instruction to the servants is her instruction to us across every century: do whatever he tells you.',
        fruit: 'Fidelity to Jesus\'s word',
      },
      {
        number: 3,
        image: require('../../../assets/Rosary/luminous-3-proclamation.png'),
        mystery: 'The Proclamation of the Kingdom of God',
        scripture:
          '"The time is fulfilled, and the kingdom of God is at hand; repent and believe in the gospel."',
        scriptureRef: 'Mark 1:15',
        reflection:
          'Jesus announces the Kingdom — not a political empire but a new way of being human: mercy over judgment, service over status, love over law kept for its own sake. Every time we act from love, we build a brick of that Kingdom.',
        fruit: 'Repentance and trust in God',
      },
      {
        number: 4,
        image: require('../../../assets/Rosary/luminous-4-transfiguration.png'),
        mystery: 'The Transfiguration',
        scripture:
          '"His face shone like the sun, and his garments became white as light."',
        scriptureRef: 'Matthew 17:2',
        reflection:
          'On the mountain, the veil is lifted. The disciples glimpse who Jesus truly is — divine glory shining through human flesh. This moment sustained them through the darkness of Good Friday. We too need mountaintop moments that carry us through the valleys.',
        fruit: 'Desire for holiness',
      },
      {
        number: 5,
        image: require('../../../assets/Rosary/luminous-5-eucharist.png'),
        mystery: 'The Institution of the Eucharist',
        scripture:
          '"This is my body, which is given for you. Do this in remembrance of me."',
        scriptureRef: 'Luke 22:19',
        reflection:
          'At the Last Supper, Jesus gives himself completely — body, blood, soul, divinity — under the form of bread and wine. This gift has never ceased. Every Mass makes present this same sacrifice and this same love. How do we receive him?',
        fruit: 'Adoration and reverence for the Eucharist',
      },
    ],
  },
  {
    id: 'sorrowful',
    title: 'Sorrowful Mysteries',
    subtitle: 'The Passion and Death of Christ',
    icon: 'water-outline',
    color: '#B85C6E',
    days: 'Tuesday & Friday',
    decades: [
      {
        number: 1,
        image: require('../../../assets/Rosary/sorrowful-1-agony.png'),
        mystery: 'The Agony in the Garden',
        scripture:
          '"Father, if you are willing, remove this cup from me. Nevertheless, not my will, but yours, be done."',
        scriptureRef: 'Luke 22:42',
        reflection:
          'Jesus kneels in Gethsemane, sweating blood, while his disciples sleep. He is terrified. He asks for another way. And then he surrenders. The prayer of Gethsemane is the most honest prayer ever prayed. God welcomes our fear as long as we bring it to him.',
        fruit: 'Conformity to God\'s will in suffering',
      },
      {
        number: 2,
        image: require('../../../assets/Rosary/sorrowful-2-scourging.png'),
        mystery: 'The Scourging at the Pillar',
        scripture:
          '"By his wounds we are healed."',
        scriptureRef: 'Isaiah 53:5',
        reflection:
          'Jesus is bound and scourged with brutal severity. He endures physical pain of an intensity most of us will never know. Yet Christian tradition has always seen his wounds as the source of healing. The broken body of Christ mends our broken world.',
        fruit: 'Mortification of the senses, penance',
      },
      {
        number: 3,
        image: require('../../../assets/Rosary/sorrowful-3-crowning-with-thorns.png'),
        mystery: 'The Crowning with Thorns',
        scripture:
          '"And they stripped him and put a scarlet robe on him, and twisting together a crown of thorns, they put it on his head."',
        scriptureRef: 'Matthew 27:28-29',
        reflection:
          'The soldiers mock a king with a crown of thorns. But in a divine irony, this is the coronation of the true King. Every act of humiliation endured for love is quietly crowned by God. The thrones of the proud crumble; the low are exalted.',
        fruit: 'Moral courage, contempt for the world\'s false honours',
      },
      {
        number: 4,
        image: require('../../../assets/Rosary/sorrowful-4-carrying-the-cross.png'),
        mystery: 'Jesus carries the cross',
        scripture:
          '"If anyone would come after me, let him deny himself and take up his cross and follow me."',
        scriptureRef: 'Matthew 16:24',
        reflection:
          'The cross is not an accident of history; Jesus carries it deliberately. And he calls us to do the same with our own. Discipleship has never been promise of comfort but of meaning — the profound meaning found in suffering embraced for love.',
        fruit: 'Patience under suffering',
      },
      {
        number: 5,
        image: require('../../../assets/Rosary/sorrowful-5-crucifixion.png'),
        mystery: 'The Crucifixion and Death of Jesus',
        scripture:
          '"Father, into your hands I commit my spirit."',
        scriptureRef: 'Luke 23:46',
        reflection:
          'The final breath, the final surrender. Jesus gives his spirit into the Father\'s hands. This is the most complete act of trust ever made. At our own death, these same words can be our prayer — a hand placed entirely in God\'s.',
        fruit: 'Salvation of souls, perseverance in faith',
      },
    ],
  },
  {
    id: 'glorious',
    title: 'Glorious Mysteries',
    subtitle: 'The Resurrection and Glory of Christ',
    icon: 'star-outline',
    color: '#7CB87E',
    days: 'Wednesday & Sunday',
    decades: [
      {
        number: 1,
        image: require('../../../assets/Rosary/glorious-1-resurrection.png'),
        mystery: 'The Resurrection',
        scripture:
          '"He is not here, for he has risen, as he said."',
        scriptureRef: 'Matthew 28:6',
        reflection:
          'The tomb is empty. Death, which seemed the final word, is not. The stone is rolled away not to let Jesus out — he is already gone — but to let us in, to see and believe. The Resurrection is not a legend; it is the hinge of all history and the basis of all hope.',
        fruit: 'Faith',
      },
      {
        number: 2,
        image: require('../../../assets/Rosary/glorious-2-ascension.png'),
        mystery: 'The Ascension',
        scripture:
          '"He was lifted up, and a cloud took him out of their sight."',
        scriptureRef: 'Acts 1:9',
        reflection:
          'Jesus ascends to the Father — not abandoning his disciples but elevating human nature to God\'s right hand. He goes to prepare a place. His departure is a gift: now he is present not in one place but everywhere, in every Eucharist, in every act of love.',
        fruit: 'Hope and desire for heaven',
      },
      {
        number: 3,
        image: require('../../../assets/Rosary/glorious-3-holy-spirit.png'),
        mystery: 'The Descent of the Holy Spirit',
        scripture:
          '"They were all filled with the Holy Spirit and began to speak in other tongues."',
        scriptureRef: 'Acts 2:4',
        reflection:
          'Fifty days after Easter, the frightened disciples in the upper room are transformed by fire. The same Spirit who hovered over the waters of creation now renews the face of the earth through ordinary people. That same Spirit dwells in us.',
        fruit: 'Charity, the gifts of the Holy Spirit',
      },
      {
        number: 4,
        image: require('../../../assets/Rosary/glorious-4-assumption.png'),
        mystery: 'The Assumption of Mary',
        scripture:
          '"You are the glory of Jerusalem, you are the great boast of Israel, you are the great pride of our people."',
        scriptureRef: 'Judith 15:9',
        reflection:
          'Mary, preserved from sin, is taken body and soul into heaven. She is the first to experience fully what the Resurrection promises all of us. Our bodies are not discarded; they are glorified. Flesh matters. Creation matters.',
        fruit: 'Grace of a happy death, union with Mary',
      },
      {
        number: 5,
        image: require('../../../assets/Rosary/glorious-5-coronation.png'),
        mystery: 'The Coronation of Mary as Queen of Heaven',
        scripture:
          '"A great sign appeared in heaven: a woman clothed with the sun, with the moon under her feet, and on her head a crown of twelve stars."',
        scriptureRef: 'Revelation 12:1',
        reflection:
          'The woman who said yes in a stable in Nazareth is crowned in glory. The lowly are exalted; the humble are raised high. Mary reigns not over us but for us, as a mother who intercedes without ceasing. She points, always, to her Son.',
        fruit: 'Trust in Mary\'s intercession',
      },
    ],
  },
];
