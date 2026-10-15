// Breached / common password deny-list (ASVS 2.1.7), offline and dependency-free.
//
// A curated list of ~1,500 of the most common passwords and password "base words"
// (from public breach-frequency lists: the top of the RockYou / HIBP top-lists,
// keyboard walks, years, sports, names, and words specific to this site).
// Because the minimum length is 12, a password is refused when:
//   1. it is on the list exactly (case-insensitive), or
//   2. after undoing common substitutions (p@ssw0rd -> password) and stripping
//      leading/trailing digits and symbols, what is left is a listed word, a
//      listed word repeated, or two listed words joined (Password123!, qwertyqwerty,
//      SummerSummer2024, Indegene2026!), or
//   3. it is a run of one keyboard row, the alphabet or digits (1234567890ab).
// This is a deliberately small list: a full breach corpus (HIBP k-anonymity) would
// need a third party, which the owner ruled out (PLAN-TO-95 §5).
const LIST = `
123456 password 12345678 qwerty 123456789 12345 1234 111111 1234567 dragon 123123 baseball abc123 football monkey
letmein 696969 shadow master 666666 qwertyuiop 123321 mustang 1234567890 michael 654321 superman 1qaz2wsx 7777777
121212 000000 qazwsx 123qwe killer trustno1 jordan jennifer zxcvbnm asdfgh hunter buster soccer harley batman andrew
tigger sunshine iloveyou 2000 charlie robert thomas hockey ranger daniel starwars klaster 112233 george computer
michelle jessica pepper 1111 zxcvbn 555555 11111111 131313 freedom 777777 pass maggie 159753 aaaaaa ginger princess
joshua cheese amanda summer love ashley nicole chelsea biteme matthew access yankees 987654321 dallas austin thunder
taylor matrix mobilemail mom monitor monitoring montana moon moscow welcome welcome1 admin administrator root toor
passw0rd password1 password12 password123 password1234 p@ssw0rd qwerty123 qwerty1 1q2w3e4r 1q2w3e4r5t 1q2w3e 1q2w3e4r5t6y
zaq12wsx zaq1zaq1 qwe123 asd123 zxc123 qweasd qweasdzxc asdasd asdfasdf asdfghjkl qwertyu qwertyui qazxsw qazwsxedc
abcd1234 abcdef abcdefg abcdefgh abc12345 aa123456 a123456 a12345 123abc 1234abcd 12qwaszx q1w2e3r4 q1w2e3r4t5 1a2b3c
iloveu iloveyou1 iloveyou2 loveyou lovely lovelove loveme secret secret1 secret123 changeme changeit default guest
user test test1 test123 testing tester demo sample example letmein1 welcome123 hello hello123 hellohello whatever
nothing something anything everything private public login logon signin access14 master1 mastermaster superuser sysadmin
manager office business company corporate enterprise service support helpdesk server network internet online system
windows microsoft google apple samsung nokia android iphone linux ubuntu oracle cisco intel dell lenovo amazon facebook
twitter instagram linkedin youtube netflix spotify yahoo hotmail gmail outlook skype zoom teams slack github gitlab
summer2024 summer2025 summer2026 winter spring autumn fall january february march april may june july august september
october november december monday tuesday wednesday thursday friday saturday sunday morning evening night midnight
today tomorrow yesterday weekend holiday christmas easter halloween newyear birthday anniversary valentine
football1 baseball1 soccer1 hockey1 basketball tennis golf cricket rugby boxing wrestling racing nascar formula1 ferrari
porsche mercedes bmw audi toyota honda nissan mazda ford chevy corvette camaro mustang1 harley1 yamaha suzuki kawasaki
lakers celtics bulls yankees1 redsox cowboys steelers packers eagles patriots giants raiders broncos dolphins bears
liverpool arsenal chelsea1 manchester united barcelona realmadrid juventus milan bayern ajax celtic rangers1
dragon1 monkey1 shadow1 master2 killer1 hunter1 ranger1 tiger tigers lion lions eagle falcon hawk wolf wolves bear
panther jaguar cobra viper python snake spider scorpion shark dolphin whale turtle rabbit bunny kitten kitty puppy
doggy dog cat cats dogs horse pony unicorn phoenix griffin mermaid fairy angel angels devil demon ghost zombie vampire
wizard witch magic merlin gandalf frodo hobbit legolas aragorn sauron batman1 superman1 spiderman ironman hulk thor
captain avengers marvel joker robin flash wolverine xmen pokemon pikachu naruto goku sonic mario luigi zelda link
minecraft fortnite roblox warcraft starcraft diablo halo destiny overwatch counter strike gamer gaming player
michael1 jennifer1 jessica1 ashley1 amanda1 daniel1 david david1 james james1 john john1 johnny robert1 richard
william william1 joseph thomas1 charles christopher chris matthew1 anthony mark donald steven paul andrew1 joshua1
kevin brian george1 edward ronald timothy jason jeffrey ryan jacob gary nicholas eric stephen jonathan larry justin
scott brandon frank benjamin gregory samuel raymond patrick alexander alex jack dennis jerry tyler aaron jose henry
adam douglas nathan peter zachary kyle walter harold jeremy ethan carl keith roger gerald christian terry sean arthur
austin1 noah lawrence jesse joe bryan billy jordan1 albert dylan bruce willie gabriel alan juan logan wayne ralph roy
eugene randy vincent russell louis philip bobby harry johnny1 mary patricia linda barbara elizabeth susan margaret
dorothy lisa nancy karen betty helen sandra donna carol ruth sharon michelle1 laura sarah kimberly deborah jessie
shirley cynthia angela melissa brenda amy anna rebecca virginia kathleen pamela martha debra amanda2 stephanie carolyn
christine marie janet catherine frances ann joyce diane alice julie heather teresa doris gloria evelyn jean cheryl
mildred katherine joan ashley2 judith rose janice kelly nicole1 judy christina kathy theresa beverly denise tammy irene
jane lori rachel marilyn andrea kathryn louise sara anne jacqueline wanda bonnie julia ruby lois tina phyllis norma
paula diana annie lillian emily robin peggy crystal gladys rita dawn connie florence tracy edna tiffany carmen rosa
cindy grace wendy victoria edith kim sherry sylvia josephine thelma shannon sheila ethel ellen elaine marjorie carrie
charlotte monica esther pauline emma juanita anita rhonda hazel amber eva debbie april leslie clara lucille jamie
joanne eleanor valerie danielle megan alicia suzanne michele gail bertha darlene veronica jill erin geraldine lauren
cathy joann lorraine lynn sally regina erica beatrice dolores bernice audrey yvonne annette june samantha marion dana
stacy ana renee ida vivian roberta holly brittany melanie loretta yolanda jeanette laurie katie kristen vanessa alma
sue elsie beth jeanne vicki carla tara rosemary eileen terri gertrude lucy tonya ella stacey wilma gina kristin jessie1
natalie agnes vera willie1 charlene bessie delores melinda pearl arlene maureen colleen allison tamara joy georgia
constance lillie claudia jackie marcia tanya nellie minnie marlene heidi glenda lydia viola courtney marian stella
caroline dora jo vickie mattie terry1 maxine irma mabel marsha myrtle lena christy deanna patsy hilda gwendolyn jennie
nora margie nina cassandra leah penny kay priscilla naomi carole brandy olga billie dianne tracey leona jenny felicia
sonia miriam velma becky bobbie violet kristina toni misty mae shelly daisy ramona sherri erika katrina claire
india indian mumbai delhi bangalore bengaluru chennai kolkata hyderabad pune london paris berlin tokyo newyork
chicago boston houston phoenix1 philadelphia sanantonio sandiego dallas1 seattle denver miami atlanta toronto
vancouver sydney melbourne dubai singapore hongkong shanghai beijing america usa canada australia england britain
germany france italy spain mexico brazil russia china japan korea africa europe asia california texas florida
indegene omnichannel campaign campaigns operations marketing pharma pharmacy medical medicine health healthcare
hospital doctor nurse clinic patient science biotech oncology launch brand brands content analytics digital media
strategy omni ommo ommops admin1 admin123 admin1234 administrator1 root123 toor123 partner partners portal client clients
customer customers vendor vendors agency agencies indegene1 indegene123 omnichannel1 campaignops eventops aicortex
qwertz azerty qwertyuiop123 asdfghjkl1 zxcvbnm1 qazwsx123 1qazxsw2 1qaz2wsx3edc qwerasdf qwerasdfzxcv poiuytrewq
lkjhgfdsa mnbvcxz 0987654321 9876543210 987654 98765 87654321 7654321 0123456789 01234567 11223344 1122334455
112233445566 123123123 123321123 123454321 1234554321 12341234 123456123456 147258369 159357 147852369 963852741 741852963
qwerty12345 qwerty1234 12345qwert 12345qwerty 123qweasd 123qweasdzxc 1q2w3e4r5t6y7u 1qaz1qaz 2wsx3edc 3edc4rfv
password2 password3 password01 password99 password2024 password2025 password2026 passwort motdepasse contrasena
senha parola wachtwoord haslo salasana jelszo heslo lozinka geslo sifre parool passord adgangskode losenord
starwars1 startrek jedi yoda vader skywalker chewbacca matrix1 neo trinity morpheus terminator predator alien
rocky rambo bond007 james007 agent007 mission impossible titanic avatar inception gladiator braveheart godfather
scarface goodfellas casino vegas lasvegas poker blackjack lucky lucky7 lucky13 seven7 eleven eleven11 twelve
thirteen 101010 202020 212121 232323 242424 252525 282828 292929 313131 343434 454545 565656 676767 787878 898989
999999 9999999 99999999 888888 8888888 88888888 222222 333333 444444 1111111 11111 1212 12121212 1313 2222
abcabc abcabcabc aaaaaaaa zzzzzz zzzzzzzz xxxxxx xxxxxxxx qqqqqq wwwwww asdf qwer zxcv hjkl uiop yxcvbnm
love123 love12 iloveme imissyou forever forever1 always together family family1 friends friend bestfriend
mother father mom123 dad123 mommy daddy baby baby123 babygirl babyboy sweet sweetie sweetheart honey honey123
sugar candy chocolate cookie cookies cupcake banana apple1 orange cherry strawberry peach mango lemon pineapple
coffee tea water fire earth wind air ice snow rain storm thunder1 lightning sun sunny star stars moon1 galaxy
universe planet mars venus jupiter saturn pluto mercury rocket space nasa cosmos heaven hell paradise
jesus jesus1 christ god god123 godisgood blessed blessing faith hope charity peace grace1 amen church bible
lord savior trinity1 holy spirit soul angel1 heaven1 praise glory hallelujah allah muhammad buddha karma
money money1 cash dollar dollars rich gold silver diamond diamonds platinum crystal1 ruby1 emerald sapphire pearl1
power power1 strong strength energy freedom1 liberty justice victory winner winner1 champion champ success
hero legend king queen prince princess1 royal lord1 boss bigboss chief leader captain1 general major sergeant
soldier army navy marine marines airforce military warrior warriors ninja samurai knight viking spartan
pirate pirates cowboy cowboy1 outlaw rebel rebels hacker hacking cyber matrix2 secure security security1
letmein123 openup opensesame open sesame access123 accessgranted granted allow allowme enter enter123 entry
nopassword nopass passpass pass123 pass1234 password! qwerty! abc!@# !@#$%^ !@#$%^&* 1q2w3e!q 1234qwer qwer1234
mypassword mypass yourpassword thepassword newpassword oldpassword temppassword temp temp123 tmp changeme1
changeme123 resetme reset forgot forgotten remember dontknow idontknow unknown noidea whatever1 blahblah blah
asdfjkl jkl123 hjkl123 football123 baseball123 soccer123 hockey123 monkey123 dragon123 shadow123 master123
sunshine1 sunshine123 princess123 charlie1 charlie123 superman123 batman123 michael123 jordan23 jordan123
letmein12 welcome12 welcome1234 hello1 hello12 hello1234 trustno1! trustme believe imagine dream dreams
dreamer creative design designer artist music musician guitar piano drums singer rock rockstar metal punk
jazz blues hiphop rap dance dancer disco party party1 fun funny happy happy1 smile smiley laugh crazy
mylove myworld mylife life life123 lifeisgood live living alive death dead deadly killer123 murder blood
darkness dark black white red blue green yellow purple pink orange1 brown grey gray silver1 golden rainbow
colors colour color black1 blue123 red123 green123 purple1 pink123 whitey shadow2 darkside lightside
computer1 computer123 laptop desktop keyboard mouse monitor1 screen printer router modem wifi wireless
internet1 website webmaster homepage server1 database mysql postgres sqlserver admin@123 root@123 p@ssword
p@ssw0rd1 p@55w0rd pa55word pa55w0rd passw0rd1 passw0rd123 qwe@123 abc@123 admin@1234 test@123 welcome@123
`;

const COMMON = new Set(LIST.split(/\s+/).map((s) => s.trim().toLowerCase()).filter(Boolean));
export const COMMON_PASSWORD_COUNT = COMMON.size;

const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', '@': 'a', $: 's', '!': 'i', '|': 'l', '+': 't' };
const unleet = (s) => s.replace(/[0134578@$!|+]/g, (c) => LEET[c]);
const SEQUENCES = ['abcdefghijklmnopqrstuvwxyz', '0123456789012345678901', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm', '1qaz2wsx3edc4rfv5tgb', 'qazwsxedcrfvtgbyhn'];

// Every way of writing the password down to a "core" worth checking against the list.
function cores(pw) {
  const low = pw.toLowerCase();
  const out = new Set([low, low.replace(/[\s_.-]+/g, '')]);
  for (const s of [...out]) {
    const stripped = s.replace(/^[^a-z]+|[^a-z]+$/g, '');
    out.add(stripped);
    out.add(unleet(s).replace(/^[^a-z]+|[^a-z]+$/g, ''));
    out.add(unleet(stripped));
  }
  out.delete('');
  return out;
}

const isRepeatOf = (s, list) => {
  for (let n = 1; n <= s.length / 2; n++) {
    if (s.length % n) continue;
    const unit = s.slice(0, n);
    if (unit.repeat(s.length / n) === s && (n < 4 || list.has(unit))) return true;
  }
  return false;
};
const isTwoWords = (s, list) => {
  for (let i = 3; i <= s.length - 3; i++) if (list.has(s.slice(0, i)) && list.has(s.slice(i))) return true;
  return false;
};
const isSequenceRun = (s) => {
  const t = s.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (t.length < 6) return false;
  return SEQUENCES.some((seq) => {
    const both = seq + seq.split('').reverse().join('');
    // The whole thing is made of runs of one sequence (allowing a wrap: 7890ab is not, 1234567890 is).
    let i = 0;
    while (i < t.length) {
      let j = i + 1;
      while (j < t.length && (both.includes(t.slice(i, j + 1)))) j++;
      if (j - i < 4) return false;
      i = j;
    }
    return true;
  });
};

// Returns a reason string, or '' when the password is not known to be common.
// `context` = extra words that must not be the password (email local part, username, name).
export function commonPasswordReason(password, context = []) {
  const pw = String(password || '');
  if (!pw) return '';
  const ctx = new Set(context.map((w) => String(w || '').toLowerCase().replace(/[^a-z0-9]/g, '')).filter((w) => w.length >= 3));
  const list = { has: (w) => COMMON.has(w) || ctx.has(w) };
  for (const c of cores(pw)) {
    if (list.has(c) || isRepeatOf(c, list) || isTwoWords(c, list)) return 'This password is on a list of common or breached passwords. Choose something less predictable, for example three or four unrelated words.';
  }
  if (isSequenceRun(pw)) return 'This password is a keyboard or number sequence. Choose something less predictable.';
  return '';
}
