export type Station = {
  number: number;
  title: string;
  image: number;
  scripture: string;
  scriptureRef: string;
  reflection: string;
  prayer: string;
};

// Cover artwork for the screen intro banner
export const STATIONS_COVER = require('../../../assets/stations/stations-cover.png');

export const STATIONS_OF_THE_CROSS: Station[] = [
  {
    number: 1,
    image: require('../../../assets/stations/station-01-condemned.png'),
    title: 'Jesus is condemned to death',
    scripture:
      '"Pilate said to them, "What shall I do with Jesus who is called Christ?" They all said, "Let him be crucified!"',
    scriptureRef: 'Matthew 27:22',
    reflection:
      'Jesus stands before Pilate, innocent yet condemned. He accepts this unjust sentence out of love for us. How often do we condemn others — or ourselves — without mercy? Let us pray for the grace of right judgment.',
    prayer:
      'Lord Jesus, you were unjustly condemned yet remained silent. Grant us the courage to stand for truth even when it costs us greatly. Amen.',
  },
  {
    number: 2,
    image: require('../../../assets/stations/station-02-takes-cross.png'),
    title: 'Jesus takes up his cross',
    scripture:
      '"And he went out, bearing his own cross, to the place called the place of a skull."',
    scriptureRef: 'John 19:17',
    reflection:
      'Jesus willingly receives the heavy wood of the cross. He does not run from suffering but embraces it as the instrument of our salvation. We too carry crosses — illness, grief, failure. He walks with us.',
    prayer:
      'Lord, help us take up our daily crosses with patience and trust in your plan. May our burdens unite us to yours. Amen.',
  },
  {
    number: 3,
    image: require('../../../assets/stations/station-03-first-fall.png'),
    title: 'Jesus falls the first time',
    scripture:
      '"Surely he has borne our griefs and carried our sorrows."',
    scriptureRef: 'Isaiah 53:4',
    reflection:
      'Exhausted and weakened, Jesus falls under the weight of the cross — and of our sin. Yet he rises. His falling is not defeat but solidarity with every person who has ever been crushed by the weight of life.',
    prayer:
      'Jesus, in my own falls and failures, remind me that you have been there too. Give me the strength to rise again. Amen.',
  },
  {
    number: 4,
    image: require('../../../assets/stations/station-04-meets-mother.png'),
    title: 'Jesus meets his mother Mary',
    scripture:
      '"And a sword will pierce your own soul too."',
    scriptureRef: 'Luke 2:35',
    reflection:
      'Mary and Jesus gaze at each other in the midst of immense suffering. The love between a mother and her son in this moment speaks to every parent who has watched a child suffer, and every child who has caused a parent pain.',
    prayer:
      'Mary, Mother of Sorrows, intercede for all mothers and children in pain. Teach us your quiet, steadfast love. Amen.',
  },
  {
    number: 5,
    image: require('../../../assets/stations/station-05-simon-helps.png'),
    title: 'Simon of Cyrene helps Jesus carry the cross',
    scripture:
      '"They compelled a man named Simon of Cyrene to carry his cross."',
    scriptureRef: 'Matthew 27:32',
    reflection:
      'Simon was forced — not volunteering — yet this ordinary man became part of the story of salvation. God works through reluctant helpers too. Who in your life is carrying a cross you could help lighten?',
    prayer:
      'Lord, open our eyes to those around us who need help with their cross today. Use our hands as yours. Amen.',
  },
  {
    number: 6,
    image: require('../../../assets/stations/station-06-veronica.png'),
    title: 'Veronica wipes the face of Jesus',
    scripture:
      '"Blessed are the pure in heart, for they shall see God."',
    scriptureRef: 'Matthew 5:8',
    reflection:
      'Tradition tells us Veronica pressed a cloth to Jesus\'s face and received his image in return. Every act of compassion toward the suffering is a touch on the face of Christ. What face of Jesus have we failed to wipe today?',
    prayer:
      'Jesus, wherever we see you in the suffering of others, give us Veronica\'s courage to act without counting the cost. Amen.',
  },
  {
    number: 7,
    image: require('../../../assets/stations/station-07-second-fall.png'),
    title: 'Jesus falls the second time',
    scripture:
      '"He was despised and rejected by men; a man of sorrows and acquainted with grief."',
    scriptureRef: 'Isaiah 53:3',
    reflection:
      'Jesus falls again. The weight grows heavier. He experiences what it is to be at the absolute end of one\'s strength. No depth of human despair is foreign to him. He has been here.',
    prayer:
      'Lord, when we despair and feel we cannot go on, remind us you fell too — and rose again. Be near to the broken-hearted. Amen.',
  },
  {
    number: 8,
    image: require('../../../assets/stations/station-08-women-of-jerusalem.png'),
    title: 'Jesus speaks to the women of Jerusalem',
    scripture:
      '"Daughters of Jerusalem, do not weep for me, but weep for yourselves and for your children."',
    scriptureRef: 'Luke 23:28',
    reflection:
      'Even in his own agony, Jesus thinks of others. He turns to the weeping women and speaks of a deeper sorrow — the sorrow of sin and its consequence. His compassion outlasts his pain.',
    prayer:
      'Jesus, give us hearts large enough to care for others even in our own suffering. May our tears become seeds of mercy. Amen.',
  },
  {
    number: 9,
    image: require('../../../assets/stations/station-09-third-fall.png'),
    title: 'Jesus falls the third time',
    scripture:
      '"Though he falls, he shall not be cast headlong, for the Lord upholds his hand."',
    scriptureRef: 'Psalm 37:24',
    reflection:
      'Three falls — the number of Peter\'s denials, the number of Jesus\'s days in the tomb. This third fall is the deepest. And yet he rises. God does not abandon his Son, and he does not abandon us.',
    prayer:
      'Father, when we have fallen for what feels like the last time, raise us up with the strength that raised your Son. Amen.',
  },
  {
    number: 10,
    image: require('../../../assets/stations/station-10-stripped.png'),
    title: 'Jesus is stripped of his garments',
    scripture:
      '"They divided his garments among them by casting lots."',
    scriptureRef: 'John 19:24',
    reflection:
      'Jesus is stripped of everything — clothes, dignity, comfort. He is left with nothing but his love for us. How much do we cling to possessions, reputation, comfort? He shows us a different freedom.',
    prayer:
      'Lord, help us to hold loosely to things that do not last, and cling to the love that is eternal. Amen.',
  },
  {
    number: 11,
    image: require('../../../assets/stations/station-11-nailed.png'),
    title: 'Jesus is nailed to the cross',
    scripture:
      '"Father, forgive them, for they know not what they do."',
    scriptureRef: 'Luke 23:34',
    reflection:
      'As the nails are driven in, Jesus prays for those who are killing him. This is the most radical act of forgiveness in history. It confronts every grudge we have held and every enemy we have refused to forgive.',
    prayer:
      'Jesus, give us the grace to forgive as you forgave — completely, unconditionally, even from the cross of our own pain. Amen.',
  },
  {
    number: 12,
    image: require('../../../assets/stations/station-12-dies.png'),
    title: 'Jesus dies on the cross',
    scripture:
      '"And Jesus uttered a loud cry and breathed his last."',
    scriptureRef: 'Mark 15:37',
    reflection:
      'The Son of God dies. Creation trembles — the veil of the temple tears, the earth shakes. This is the moment all of human history pointed toward and from which all healing flows. Love pays the ultimate price.',
    prayer:
      'Lord Jesus, we stand before the cross in silence and gratitude. Your death is our life. Your wound is our healing. Amen.',
  },
  {
    number: 13,
    image: require('../../../assets/stations/station-13-taken-down.png'),
    title: 'Jesus is taken down from the cross',
    scripture:
      '"He himself bore our sins in his body on the tree."',
    scriptureRef: '1 Peter 2:24',
    reflection:
      'Mary receives the body of her Son — the Pietà. This moment of a mother\'s grief touches every heart that has held someone they love in death. Grief is not a failure of faith; it is the price of love.',
    prayer:
      'Mary, comfort all who grieve. Hold us as you held your Son, and remind us the tomb is not the end. Amen.',
  },
  {
    number: 14,
    image: require('../../../assets/stations/station-14-tomb.png'),
    title: 'Jesus is laid in the tomb',
    scripture:
      '"He made his grave with the wicked and with a rich man in his death."',
    scriptureRef: 'Isaiah 53:9',
    reflection:
      'The stone is rolled across the entrance. It is Saturday. The disciples are hiding in fear. This silence before Sunday is the silence of every Lenten fast, every dark night of the soul. But Sunday is coming.',
    prayer:
      'Lord, in our darkest moments of waiting, teach us to trust the dawn that is coming. We believe in the Resurrection. Amen.',
  },
];
