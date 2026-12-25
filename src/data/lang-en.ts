// English data for the learning path, ordered by how often it occurs in
// everyday text: learning the top of each list first pays off the most.

const split = (s: string) => s.trim().split(/\s+/)

export const FREQ_EN = split(`
  the of and to a in is you that it he was for on are as with his they at be this have from
  or one had by word but not what all were we when your can said there use an each which she do
  how their if will up other about out many then them these so some her would make like him into
  time has look two more write go see number no way could people my than first water been call who
  its now find long down day did get come made may part over new sound take only little work know
  place year live me back give most very after thing our just name good sentence man think say
  great where help through much before line right too mean old any same tell boy follow came want
  show also around form three small set put end does another well large must big even such because
  turn here why ask went men read need land different home us move try kind hand picture again
  change off play spell air away animal house point page letter mother answer found study still
  learn should world high every near add food between own below country plant last school father
  keep tree never start city earth eye light thought head under story saw left few while along
  might close something seem next hard open example begin life always those both paper together got
  group often run important until children side feet car mile night walk white sea began grow took
  river four carry state once book hear stop without second later miss idea enough eat face watch
  far really almost let above girl sometimes mountain cut young talk soon list song being leave
  family body music color stand sun question fish area mark dog horse birds problem complete room
  knew since ever piece told usually friends easy heard order red door sure become top ship across
  today during short better best however low hours black products happened whole measure remember
  early waves reached listen wind rock space covered fast several hold himself toward five step
  morning passed vowel true hundred against pattern numeral table north slowly money map farm
  pulled draw voice seen cold cried plan notice south sing war ground fall king town unit figure
  certain field travel wood fire upon done english road half ten fly gave box finally wait correct
  oh quickly person became shown minutes strong verb stars front feel fact inches street decided
  contain course surface produce building ocean class note nothing rest carefully scientists inside
  wheels stay green known island week less machine base ago stood plane system behind ran round
  boat game force brought understand warm common bring explain dry though language shape deep
  thousands yes clear equation yet government filled heat full hot check object am rule among noun
  power cannot able six size dark ball material special heavy fine pair circle include built can't
  matter square syllables perhaps bill felt suddenly test direction center farmers ready anything
  divided general energy subject europe moon region return believe dance members picked simple
  cells paint mind love cause rain exercise eggs train blue wish drop developed window difference
  distance heart sit sum summer wall forest probably legs sat main winter wide written length
  reason kept interest arms brother race present beautiful store job edge past sign record finished
  discovered wild happy beside gone sky glass million west lay weather root instruments meet third
  months paragraph raised represent soft whether clothes flowers shall teacher held describe drive
  cross speak solve appear metal son either ice sleep village factors result jumped snow ride care
  floor hill pushed baby buy century outside everything tall already instead phrase soil bed copy
  free hope spring case laughed nation quite type themselves temperature bright lead everyone method
  section lake iron within dictionary hair age amount scale pounds although per broken moment tiny
  possible gold milk quiet natural lot stone act build middle speed count consonant someone sail
  rolled bear wonder smiled angle fraction africa killed melody bottom trip hole poor fight surprise
  french died beat exactly remain dress cat couldn't fingers row least catch climbed wrote shouted
  continued itself else plains gas england burning design joined foot law ears grass you're grew
  skin valley cents key president brown trouble cool cloud lost sent symbols wear bad save
  experiment engine alone drawing east choose single touch information express mouth yard equal
  decimal yourself control practice report straight rise statement stick party seeds suppose woman
  coast bank period wire pay clean visit bit whose received garden please strange caught fell team
  god captain direct ring serve child desert increase history cost maybe business separate break
  uncle hunting flow lady students human art feeling supply corner electric insects crops tone hit
  sand doctor provide thus won't cook bones mall board modern compound mine wasn't fit addition belong
  safe soldiers guess silent trade rather compare crowd poem enjoy elements indicate except expect
  flat seven interesting sense string blow famous value wings movement pole exciting branches thick
  blood spot bell fun loud consider suggested thin position entered fruit tied rich dollars send
  sight chief japanese stream planets rhythm eight science major observe tube necessary weight meat
  lifted process army hat property particular swim terms current park sell shoulder industry wash
  block spread cattle wife sharp company radio we'll action capital factories settled yellow isn't
  southern truck fair printed wouldn't ahead chance born level triangle molecules france repeated
  column western church sister oxygen plural various agreed opposite wrong chart prepared pretty
  solution fresh shop suffix especially shoes actually nose afraid dead sugar adjective fig office
  huge gun similar death score forward stretched experience rose allow fear workers washington
  greek women bought led march northern create british difficult match win doesn't steel total
  deal determine evening hoe rope cotton apple details entire corn substances smell tools conditions
  cows track arrived located sir seat division effect underline view
`).filter((w) => /^[a-z]+$/.test(w))

// Word combinations that occur together most often. Typing them as one unit
// is how fast typists get through the small words between the big ones.
export const PHRASES_EN = [
  'of the',
  'in the',
  'to the',
  'on the',
  'and the',
  'for the',
  'to be',
  'at the',
  'it is',
  'from the',
  'with the',
  'that the',
  'by the',
  'is a',
  'of a',
  'in a',
  'it was',
  'as a',
  'is the',
  'one of the',
  'there is',
  'there are',
  'this is',
  'we are',
  'you are',
  'they are',
  'do not',
  'can be',
  'will be',
  'has been',
  'have been',
  'had been',
  'would be',
  'should be',
  'could be',
  'need to',
  'want to',
  'going to',
  'have to',
  'has to',
  'able to',
  'as well',
  'as well as',
  'such as',
  'so that',
  'more than',
  'less than',
  'at least',
  'at all',
  'of course',
  'in order to',
  'in fact',
  'for example',
  'at the same time',
  'the end of',
  'the rest of',
  'a lot of',
  'some of the',
  'all of the',
  'most of the',
  'part of the',
  'out of',
  'out of the',
  'up to',
  'up and down',
  'back to',
  'next to',
  'each other',
  'one another',
  'right now',
  'last year',
  'next year',
  'this year',
  'every day',
  'all day',
  'this time',
  'last time',
  'the first time',
  'for a while',
  'after all',
  'by the way',
  'on the other hand',
  'in other words',
  'as soon as',
  'as long as',
  'even if',
  'even though',
  'rather than',
  'instead of',
  'because of',
  'in front of',
  'on top of',
  'in spite of',
  'due to',
  'according to',
  'in addition to',
  'as far as',
  'how many',
  'how much',
  'how long',
  'what is',
  'what are',
  'what was',
  'who is',
  'where is',
  'why not',
  'let us',
  'thank you',
  'see you',
  'how are you',
  'it is not',
  'that is',
  'that was',
  'this was',
  'here is',
  'there was',
  'there were',
  'if you',
  'when you',
  'you can',
  'you will',
  'you have',
  'we can',
  'we have',
  'we will',
  'they have',
  'they will',
  'it will',
  'it has',
  'he was',
  'she was',
  'he said',
  'she said',
  'i am',
  'i was',
  'i have',
  'i will',
  'i think',
  'i know',
  'i want',
  'do you',
  'did you',
  'can you',
  'would you',
  'will you',
  'are you',
  'have you',
  'make sure',
  'take care',
  'find out',
  'look at',
  'look for',
  'think about',
  'talk about',
  'come back',
  'go back',
  'get up',
  'set up',
  'pick up',
  'give up',
  'turn on',
  'turn off',
  'not only',
  'but also',
  'either or',
  'more and more',
  'over and over',
  'again and again',
  'side by side',
  'step by step',
  'day by day',
  'from time to time',
  'in the end',
  'at the end',
  'in the middle',
  'at first',
  'at last',
  'so far',
  'as usual',
  'in general',
  'on time',
  'in time',
  'all the time',
  'most of all',
  'first of all',
  'a little',
  'a few',
  'quite a few',
  'no one',
  'any more',
  'once again',
  'right away',
  'as if',
  'what if',
  'in case',
  'just in case',
  'the same as',
  'the other',
  'the next',
  'the last',
  'the best',
  'the most',
  'the world',
  'the way',
  'the people',
]

export const BIGRAMS_EN = split(`
  th he in er an re on at en nd ti es or te of ed is it al ar st to nt ng se ha as ou io le ve co me de
  hi ri ro ic ne ea ra ce li ch ll be ma si om ur
`)

export const TRIGRAMS_EN = split(`
  the and ing ion tio ent ati for her ter hat tha ere ate his con res ver all ons nce men ith ted ers pro
  thi wit are ess not ive was ect rea com eve per int est sta cti ica ist ear ain one our iti rat
`)

export const AFFIXES_EN = split(`
  ing ed er ly tion ment ness able less ful ous ive ize est al ity ship ward un re in dis pre con com ex
  pro over under inter sub
`)
