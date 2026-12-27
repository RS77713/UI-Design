"""Rebuild the illustrated personal project report from the saved evidence."""
from pathlib import Path
import json
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics as fm
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.utils import simpleSplit, ImageReader

root=Path(__file__).resolve().parents[1]
docs=root/'docs'
live=docs/'live'
journey=json.loads((live/'journey.json').read_text())
site=journey['site']
assert len(journey['checks'])==9 and journey['checks'][-2]['cash']==610
dest=root/'output/pdf/StockStart Personal.pdf'
dest.parent.mkdir(exist_ok=True,parents=True)
for font,file in [('R','segoeui'),('B','segoeuib')]:
    fm.registerFont(TTFont(font,'C:/Windows/Fonts/'+file+'.ttf'))
C=canvas.Canvas(str(dest),pagesize=A4)
C.setTitle('StockStart Personal | Interface design, engineering and evaluation')
C.setAuthor('Edgars Mihailovskis')
W,H=A4
L=43
A=W-2*L
ink='#102E24'
body='#233F35'
jade='#0E664B'
lime='#BEF56D'
soft='#E8F4EC'
white='#FFFFFF'
muted='#506A60'
line='#CFDED6'
n=0
count=0
def box(x,y,w,h,col,r=0):
    C.setFillColor(HexColor(col))
    C.roundRect(x,H-y-h,w,h,r,fill=1,stroke=0)
def txt(x,y,t,size=11,font='R',col=body,align='left'):
    C.setFillColor(HexColor(col))
    C.setFont(font,size)
    assert x+(fm.stringWidth(t,font,size) if align=='left' else 0)<W-12,t
    (C.drawString if align=='left' else C.drawRightString)(x,H-y-size,t)
def pic(f,x,y,w):
    im=ImageReader(str(live/(f+'.png')))
    iw,ih=im.getSize()
    h=w*ih/iw
    C.drawImage(im,x,H-y-h,w,h,mask='auto')
    return h
def lines(x,y,t,w=A,sz=11.4,lh=16.5,font='R',color=body):
    for s in simpleSplit(t,font,sz,w):
        txt(x,y,s,sz,font,color)
        y+=lh
    return y
def start(cat,title):
    global n,y
    if n:
        print(n,round(y))
        C.showPage()
    n+=1
    C.bookmarkPage('p'+str(n))
    C.addOutlineEntry(title,'p'+str(n))
    txt(L,29,'STOCKSTART   /   PERSONAL PROJECT',9,'B',jade)
    txt(W-L,29,cat.upper(),9,'B',muted,'right')
    box(L,53,A,1,line)
    txt(L,70,title,25,'B',ink)
    box(L,793,A,1,line)
    txt(L,803,'Edgars Mihailovskis     /     Riga     2026',9,'R',muted)
    txt(W-L,803,'%02d'%n,10,'B',jade,'right')
    y=120
def p(t):
    global y,count
    count+=len(t.split())
    y=lines(L,y,t)+10
def h(t):
    global y
    txt(L,y+3,t,14,'B',jade)
    y+=27
def cap(t):
    global y
    y=lines(L,y+6,t,A,9.3,13,'R',muted)+10
def note(t):
    global y,count
    count+=len(t.split())
    ht=26+16*len(simpleSplit(t,'B',11,A-30))
    box(L,y,A,ht,soft,7)
    box(L,y+7,3,ht-14,jade)
    lines(L+15,y+11,t,A-30,11,16,'B',ink)
    y+=ht+12
def table(widths,rows,sz=10.6,pad=8,lh=14.5):
    global y,count
    widths=widths+[A-sum(widths)]
    for i,row in enumerate(rows):
        if i: count+=sum(len(s.split()) for s in row)
        fonts=['B' if not i or j==0 else 'R' for j in range(len(row))]
        ht=max(len(simpleSplit(t,f,sz,w-16)) for t,f,w in zip(row,fonts,widths))*lh+pad*2
        box(L,y,A,ht,ink if not i else (soft if i%2 else '#F6F9F7'))
        x=L
        for t,f,w in zip(row,fonts,widths):
            lines(x+8,y+pad-1,t,w-16,sz,lh,f,white if not i else (jade if x==L else body))
            x+=w
        y+=ht
    y+=12

n=1
C.bookmarkPage('p1')
C.addOutlineEntry('StockStart Personal','p1')
box(0,0,W,H,ink)
txt(L,47,'PERSONAL PROJECT     /     WEB AND MOBILE DESIGN',10,'B',lime)
txt(L,119,'StockStart',55,'B',white)
txt(L,201,'A practice portfolio for first-time investors',21,'R',white)
txt(L,243,'Interface design, engineering and evaluation',14,'R','#B7D6C8')
box(L,318,A,1,'#44705F')
for j,(a,b) in enumerate([('Starting cash','$1,000'),('Two shares','$240'),('Cash left','$760')]):
    x=L+j*174
    txt(x,346,a,11,'R','#B7D6C8')
    txt(x,367,b,24,'B',white)
box(L,424,A,19,'#427863',7)
box(L,424,A*.76,19,lime,7)
txt(L,458,'76% cash',11,'B',lime)
txt(W-L,458,'24% invested',11,'B',white,'right')
lines(L,504,'A worked example using two simulated NVIDIA shares at $120 each. The total stays at $1,000 as cash moves into a holding.',A-36,12,18,'R','#D1E6DA')
box(L,595,A,61,'#1B4536',8)
txt(L+15,605,'OPEN THE LIVE APPLICATION',9,'B',lime)
txt(L+15,622,site,13,'B',white)
C.linkURL(site,(L,H-656,L+A,H-595),relative=0,thickness=0)
box(L,696,A,1,'#44705F')
txt(L,717,'Edgars Mihailovskis',15,'B',white)
txt(L,747,'Riga, Latvia     /     December 2026',11,'R','#B7D6C8')
y=765

start('01    Domain analysis','Learning what a purchase changes')
p('A beginner buys two shares for $240 and sees only $760 in cash. Has the account lost money? StockStart uses this question to teach the difference between cash, holdings and total portfolio value. Its domain is financial education. A learner can repeat a decision without funding an account, sharing bank details or placing a real order.')
h('Who the interface is for')
p('One learner may recognise a name but have no idea what its ticker means. Another may know the symbol and want a short route to an order. Both can explore before registering.')
h('What UI and UX mean here')
p('The user interface (UI) consists of the controls, words, images and layout a person encounters. In the purchase dialog, the quantity field, plus button and currency labels make a decision visible. User experience (UX) includes what the person expects, understands and remembers across the entire activity, including after leaving the site.')
p('A technically successful purchase can still confuse someone who reads the smaller cash balance as a loss. The design therefore shows the cost and remaining cash before confirmation, then separates cash from holdings in Portfolio. The strongest test is whether a beginner can explain the result unaided.')
h('Boundaries of the simulation')
p('Fixed prices and sample charts isolate how quantity affects cash. They cannot demonstrate execution risk, fees or changing returns. Alerts compare saved conditions with practice prices when the Alerts page opens. They never send external messages.')
note('Demonstration plan    Start as a guest, find NVIDIA, predict the balance, buy two practice shares and account for every dollar. Then sign out and return to check persistence.')
cap('Scope    Personal build deployed on Render. The domain presentation remains pending.')

start('02    Requirements     /     03    Architecture','From a learner’s goal to a saved order')
p('The browser and mobile companion share one account API. Visitors can read public lessons without logging in. Saving activity requires a verified session.')
table([120,191],[
['User goal','Functional requirement','Acceptance check'],
['Explore','Find a company by name or ticker and read a lesson.','A failed search can be cleared to recover all six results.'],
['Practise','Register, save a company and buy whole shares within budget.','Two NVIDIA shares cost $240. A repeated request only debits once.'],
['Return','Pause an alert, sign out and sign in again.','The holding survives. Another account cannot access it.'],
['Control data','Change cookie preferences and revoke lesson storage.','Withdrawing consent deletes the optional lesson cookie.']])
h('System architecture')
def node(x,yy,w,a,b,dark=False):
    box(x,yy,w,55,ink if dark else soft,6)
    txt(x+11,yy+8,a,11.4,'B',lime if dark else jade)
    txt(x+11,yy+27,b,9.4,'R',white if dark else body)
def arrow(x,yy):
    box(x-1,yy,2,20,jade)
    C.setStrokeColor(HexColor(jade))
    C.setLineWidth(1.6)
    C.line(x-4,H-yy-16,x,H-yy-20)
    C.line(x+4,H-yy-16,x,H-yy-20)
D=(A-15)/2
node(L,y,D,'Browser','HTML, CSS, JavaScript  /  session cookie')
node(L+D+15,y,D,'React Native companion','Expo  /  bearer token in memory')
for x in [L+D/2,W-L-D/2]:
    arrow(x,y+55)
    arrow(x,y+132)
node(L,y+77,A,'Node.js and Express     /     pages and JSON API','Render views, check sessions, validate input, price orders and request currency data',True)
node(L,y+154,D,'SQL storage','Local PGlite or hosted PostgreSQL')
node(L+D+15,y+154,D,'External services','Frankfurter  /  optional Finnhub')
y+=209
cap('Figure 1. Request paths. The server alone can write balances or call the configured quote provider.')
h('Quality requirements')
p('MO2 covers responsive layouts, accessibility and observed task completion. MO3 requires orders to survive a new session. MO4 requires protected records, password hashing and control over optional storage. Each outcome needs separate evidence.')

start('04    Technical decisions','Keeping the exercise predictable')
h('Rendering and search')
p('Express renders titles, headings, company descriptions and links in HTML. Visitors can read while JavaScript loads. Filtering, forms, dialogs and price references require scripting. Personalised pages require a server request.')
p('Descriptive links connect Home, Discover and the company pages. Public destinations have individual titles, descriptions and canonical URLs. Open Graph fields include a preview image and text alternative. The sitemap lists eleven destinations, including lessons. Breadcrumbs offer a route back (Google Search Central, 2026).')
p('The robots file discourages crawling private paths, and private views carry a noindex directive. Access checks still run for direct requests. Account pages use private, no-store responses to reduce the chance of reusing a previous visitor’s balance.')
h('A reference rate with a limited role')
p('A learner comparing dollars and euros can request a dated conversion from Frankfurter (n.d.). The browser calls /api/exchange. The server requests USD to EUR, checks the currency pair, date format and positive rate, then caches the result for an hour. Sharing one request reduces repeated calls when several pages open together.')
p('A loading message changes to Retry after a 5.5-second timeout or a faulty response. Practice continues in dollars. Frankfurter requires no key. The optional quote service reads FINNHUB_API_KEY on the server and remains untested with a live key.')
h('What happens when two orders compete')
p('PGlite stores local data. The live service connects to PostgreSQL using DATABASE_URL. Accounts hold cash in cents. Sessions, watchlist entries, alerts and trades refer to their owner. Grouping trades by company reconstructs holdings without a second share count that could drift out of sync.')
p('The server chooses the practice price. A single transaction inserts the trade and deducts cash only if the balance covers the cost. If the deduction fails, the insert rolls back. The account and request identifier form a unique pair. Repeating the same request after a connection problem therefore cannot charge the account twice.')

start('04    Security and privacy     /     MO4','Who can change a portfolio?')
p('Server controls protect against exposed passwords, sessions surviving logout and unauthorised changes to another learner’s records.')
h('Registration and login')
p('The service normalises email addresses and checks their format. Passwords must contain 12 to 128 characters and cannot be entirely blank. Each password receives a random 16-byte salt. Argon2id derives a hash using 32 MiB of memory, three passes and parallelism of one. The database stores the salt and hash. An administrator inspecting a row cannot read the original password (OWASP, n.d.-a).')
p('Login uses constant-time comparison and the same error for an unknown email or incorrect password. Each IP address gets 15 attempts per 15 minutes across both forms. Multiple instances would need a shared counter.')
h('Session lifetime and authentication')
p('Login creates a random 32-byte token. The server stores its SHA-256 digest. The HTTPS cookie uses HttpOnly, SameSite=Lax, Secure and the __Host- prefix. The mobile app keeps its bearer token in memory, requiring login after restart (OWASP, n.d.-b).')
p('Protected requests check the 60-minute expiry. Logout removes the session row and clears the cookie. Expired sessions redirect browsers to login and return HTTP 401 for private API calls. Parameterised queries restrict updates to the authenticated account.')
h('Request checks and cookie choices')
p('Write requests require JSON and a client header. The server checks supplied origins, rejects cross-site requests and limits JSON bodies to 8 KB. A content security policy limits script sources and blocks framing. These controls narrow exposure to forged requests and injected content.')
p('A first visit offers essential cookies or preference management. The choice lasts 180 days. Opting in allows a 30-day cookie to remember the current lesson. Selecting Essential only later deletes it. A learner can therefore use a shared computer without leaving a lesson reminder and can still sign in to a practice account.')

start('04    Design decisions     /     MO2','Seven aspects of user experience')
p('Morville’s (2004) seven aspects connect each design choice to a question that can be tested with learners.')
table([97,209],[
['Aspect','Design decision','Question for evaluation'],
['Useful','Show spending and remaining cash together before confirmation.','Can a learner predict the effect of one additional share?'],
['Usable','Allow typing and single-share steps in the same order form.','Can someone correct an oversized order without starting again?'],
['Desirable','Use a calm dark surface and reserve lime for key actions.','Does the screen invite practice without making a purchase feel urgent?'],
['Findable','Pair the full company name with its ticker and support both in search.','Can someone locate NVIDIA using only its name, then return via NVDA?'],
['Accessible','Give controls text labels, visible focus and keyboard operation.','Can a keyboard user check the estimate and exit without buying?'],
['Credible','Identify sample prices and date the separate exchange reference.','Can the learner tell which value determines the order cost?'],
['Valuable','Keep holdings available after the session ends.','Can someone return and explain why the portfolio total stayed level?']],pad=7)
h('Inclusive design in practice')
p('Signed percentages and chart descriptions communicate direction without relying on colour. Keyboard users can skip navigation and reach labelled fields. The adjacent wordmark makes a second spoken logo label redundant. Live regions and alerts announce changes and errors.')
p('Against the standard panel, body text measures 15.82 to 1 and secondary text 9.47 to 1. Dark lettering on the lime action measures 14.05 to 1. Secondary text at the light end of the hero gradient has the smallest measured margin at 4.62 to 1. WCAG 2.2 specifies 4.5 to 1 for normal text at level AA (W3C, 2024). These samples warrant rechecking when the palette changes.')

start('04    Heuristic evaluation','Reviewing the purchase journey')
p('This review applies Nielsen’s (1994) ten heuristics. High priority means a blocked task or unintended action, medium means confusion and low concerns efficiency. Priorities reflect inspection judgements.')
table([145,159],[
['Heuristic','Finding and priority','Response or next check'],
['01   System status','High. Cost alone left the future cash balance unclear.','The estimate now shows both amounts as quantity changes.'],
['02   Match with the real world','Medium. A ticker alone assumes specialist knowledge.','Results show names and symbols. Check whether “holding” needs a definition.'],
['03   User control','High. An accidental purchase has no reversal flow.','Cancel or press Escape before confirmation. Consider a separate reset exercise.'],
['04   Consistency','Medium. The tablet links had a smaller hit area.','A common height rule now keeps navigation above the project minimum.'],
['05   Error prevention','High. A large quantity could exceed available funds.','Disable invalid confirmation and check the balance again in the transaction.'],
['06   Recognition over recall','Medium. A returning visitor may forget the symbol.','The saved watchlist keeps companies visible between sessions.'],
['07   Flexibility and efficiency','Low. Repeated tapping slows larger changes.','Direct entry and step buttons share one calculation.'],
['08   Minimal design','Medium. A floating consent panel could hide content.','The notice now occupies space in the page and leaves navigation clear.'],
['09   Error recovery','Medium. An empty search can look like missing data.','Explain that no results match and provide Clear filters.'],
['10   Help and documentation','Medium. Newcomers may expect live notifications.','Alerts explains when checks occur. Test that wording alongside the lessons.']],sz=10.4,pad=6,lh=14)
p('Observe confirmation first. Asking learners to predict their balance before clicking can reveal whether a valid order matches their intention.')

start('05    Application overview','How the dashboard groups information')
y+=pic('home',L,y,A)
cap('Figure 2. Live guest dashboard in Edge at 1440 × 900 on 27 December 2026. All share prices are illustrative.')
h('Gestalt principles in the layout')
p('Gestalt principles explain perceived grouping (Interaction Design Foundation, 2016). Proximity pairs names with symbols and prices with percentages. Spacing separates companies. The balance, list and lesson occupy distinct regions so readers can distinguish a currency conversion from a share price.')
p('Similarity makes the repeated rows comparable. Price figures share a right edge, so a reader can scan vertically. Continuity matters inside each chart as well. A connected SVG path replaces the disconnected strokes that made the earlier trend difficult to follow. Its endpoint marks the final sample while the signed number supplies a precise change.')
h('Moving between devices')
p('Flexible grids and wrapping rows let a lesson sit beside the balance on desktop. On narrow screens the cards stack under familiar headings. Breadcrumbs give a route back from each company to Discover.')

start('05    Application overview','A purchase within thumb reach')
w=(A-24)/3
for j,(f,t) in enumerate([('browse','01    Find a company'),('review','02    Review the cost'),('holdings','03    Check holdings')]):
    x=L+(w+12)*j
    txt(x,y,t,10.6,'B',jade)
    ph=pic(f,x,y+24,w)
y+=ph+24
cap('Figure 3. Live order journey at 390 × 844. Two simulated NVIDIA shares cost $120 each.')
h('Thumb safe zone')
p('Grip, hand size and device width affect reach (Ingram, 2016). At 760 CSS pixels or narrower, navigation moves to the bottom. The order dialog also opens low, with a wide confirmation control. The stepper reduces keyboard use. Learners can review the cost and cancel.')
p('The navigation target is at least 44 × 44 CSS pixels. WCAG 2.2 criterion 2.5.8 sets a 24 × 24 minimum with exceptions at level AA (W3C, 2024). Larger targets allow for imprecise taps. Test both hands and the virtual keyboard on physical devices.')
h('An alternative to touch')
p('The native HTML dialog moves focus to the quantity field. Tab stays inside during the tested step. Escape closes the dialog and restores focus to Practice buy. This follows the interaction described by MDN Web Docs (2026) and the W3C (n.d.) modal dialog pattern.')

start('06    Live deployment     /     MO3 and MO4','Does the portfolio survive sign-out?')
txt(L,y,site,13,'B',jade)
C.linkURL(site,(L,H-y-20,L+A,H-y),relative=0,thickness=0)
y+=26
cap('Render  /  27 December 2026  /  stockstart-fullstack  /  commit 2da5856  /  Node.js 24.24.0')
p('The first build started but Render could not detect a port. Binding to 0.0.0.0 on the assigned port 10000 made the service reachable. The public health check returned HTTP 200 after querying PostgreSQL.')
y+=pic('return',L,y,A)
cap('Figure 4. Live portfolio in Edge at 1280 × 900 after the second login. Both simulated holdings reappeared.')
h('Automated test on the public site')
p('A synthetic account started with $1,000. Signing out returned HTTP 401 on the private API and redirected Portfolio to sign-in. After login, the form blocked nine NVIDIA shares. Two shares cost $240. One Apple share cost a further $150.')
p('After another logout and login, the order history matched both purchases. The page and API agreed on $610 cash and $390 invested. The test ended by signing out and confirming that private access was denied.')
start('06    Performance and testing     /     MO2','Live browser measurements')
p('On 27 December 2026 Lighthouse 13.9.1 tested the live home page in Edge (Chrome for Developers, 2025). Each size used a new guest session without throttling. The two narrower sizes used mobile emulation.')
measure=json.loads((live/'measurements.json').read_text())
assert len(measure)==3 and all(m['url']==site+'/' for m in measure)
rows=[['Viewport','Performance','SEO','Accessibility','Practices','LCP','CLS']]
for m in measure:
    rows.append([str(m['width'])+' × '+str(m['height'])]+[str(m['scores'][k]) for k in ['performance','seo','accessibility','best-practices']]+[str(m['lcpMs'])+' ms',str(m['cls'])])
table([86,88,43,86,66,74],rows,sz=10,pad=8)
cap('Table 1. Scores out of 100. Practices means Best Practices. LCP measures when the largest visible content appears. CLS measures unexpected layout movement.')
p('Phone LCP was 367 ms slower than desktop. All runs flagged the back/forward cache and network dependency tree. Scores describe one run per size and cannot establish WCAG conformance.')
h('Simulator tests on the deployed site')
cases=[('android','Android 16 emulator','Chrome'),('iphone','iPhone 13 profile','WebKit'),('tablet','iPad Mini profile','WebKit'),('compact','Galaxy S9+ profile','Edge'),('desktop','Desktop','Edge')]
rows=[['Test environment','Browser','CSS pixels','Journey']]
for key,label,engine in cases:
    run=json.loads((docs/'simulators'/(key+'.json')).read_text())
    assert run['passed'] and run['site']==site
    size=run['checks'][0]
    rows.append([label,engine,str(size['w'])+' × '+str(size['h']),'Passed'])
table([158,105,117],rows,sz=10,pad=4,lh=13)
p('On 28 December 2026 each session covered charts, navigation, lesson consent, registration, rejected quantities, two NVIDIA shares, a paused alert and signing back in. Three mobile profiles also passed landscape checks. Initial HTTP 503 responses cleared on retry.')
p('The Android quantity stepper timed out once. The retry passed with the keyboard dismissed. The iPhone and iPad profiles emulate web layouts on Windows. Physical reach and beginner comprehension still need observation.')
h('Local regression checks')
p('All fifteen tests passed, including session expiry, account isolation and rollback. Earlier keyboard and overflow checks included 320 × 640. Increasing the tablet navigation height to 46 pixels resolved the original target size failure.')

start('06    Usability study     /     07    Conclusions','What the owner pilot showed')
p('On 27 December 2026 the project owner tried the deployed site with a fresh account. The remote pilot used task prompts, written replies and screenshots. Prior familiarity limits generalisation to beginners. No timings or confidence ratings were collected.')
ph=pic('owner-purchase',L,y,264)
txt(L+282,y+4,'TWO SHARES  /  NVIDIA',10,'B',jade)
lines(L+282,y+28,'The owner reported $240 spent and $760 left. The portfolio screenshot confirms two shares and a $1,000 total.',A-282,11.3,16)
lines(L+282,y+105,'The reply came with the completed order. It cannot establish when the owner first understood the cost.',A-282,10.5,15,'R',muted)
y+=ph
cap('Figure 5. Owner’s live purchase confirmation. This account is separate from the automated test in Figure 4.')
table([120,105],[
['Task','Evidence','Observation'],
['Save Amazon','Self-report','The owner reported completing the task.'],
['Buy NVIDIA','Screenshot','The cash and holding values match the order.'],
['Pause a target','Screenshots','After a follow-up prompt, the $130 NVDA target showed Paused and offered Resume.'],
['Lesson memory','Self-report','After withdrawing permission, the owner returned to the first lesson.'],
['Return to account','Self-report','The owner found the investments and available cash as expected after signing back in.']],pad=6)
h('Independent study still required')
p('Recruit five beginners, including keyboard and phone users. Obtain consent, offer withdrawal and record prompts, errors and confidence. Aim for four independent completions per task. All five should recognise that no real funds moved.')
h('Conclusions')
p('The owner’s account of saved holdings and cash agrees with the automated persistence test. The pilot did not establish whether the owner understood why the total stayed level or whether real funds moved. Ask beginners these questions separately.')

start('References','References and supporting evidence')
urls=["https://semanticstudios.com/user_experience_design/","https://www.nngroup.com/articles/ten-usability-heuristics/","https://www.w3.org/TR/WCAG22/","https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/","https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html","https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html","https://developers.google.com/search/docs/fundamentals/seo-starter-guide","https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dialog","https://developer.chrome.com/docs/lighthouse/overview","https://frankfurter.dev/","https://www.smashingmagazine.com/2016/09/the-thumb-zone-designing-for-mobile-users/","https://www.interaction-design.org/literature/topics/gestalt-principles"]
refs=[
(8,'Chrome for Developers (2025) Introduction to Lighthouse. Updated 2 June.'),
(9,'Frankfurter (n.d.) Frankfurter exchange rate and currency API.'),
(6,'Google Search Central (2026) Search Engine Optimization (SEO) Starter Guide. Updated 1 December.'),
(10,'Ingram, S. (2016) ‘The thumb zone: Designing for mobile users’, Smashing Magazine, 19 September.'),
(11,'Interaction Design Foundation (2016) What are the Gestalt Principles? 30 August.'),
(7,'MDN Web Docs (2026) <dialog> HTML dialog element. Updated 10 November.'),
(0,'Morville, P. (2004) ‘User experience design’, Semantic Studios, 21 June.'),
(1,'Nielsen, J. (1994) ‘10 usability heuristics for user interface design’, Nielsen Norman Group. Reviewed 30 January 2024.'),
(4,'OWASP (n.d.-a) Password Storage Cheat Sheet. OWASP Cheat Sheet Series.'),
(5,'OWASP (n.d.-b) Session Management Cheat Sheet. OWASP Cheat Sheet Series.'),
(3,'W3C (n.d.) Dialog (Modal) Pattern. ARIA Authoring Practices Guide.'),
(2,'W3C (2024) Web Content Accessibility Guidelines (WCAG) 2.2. W3C Recommendation, 12 December.')]
txt(L,y,'Online sources accessed 25 December 2026. Select a URL to open the source.',10.4,'R',muted)
y+=28
for idx,title in refs:
    y=lines(L,y,title,A,10.5,14,'B',ink)
    u=urls[idx]
    sz=min(9.7,(A-8)/fm.stringWidth(u,'R',1))
    txt(L,y+2,u,sz,'R',jade)
    C.linkURL(u,(L,H-y-16,L+fm.stringWidth(u,'R',sz),H-y),relative=0,thickness=0)
    y+=27
box(L,y,A,1,line)
y+=9
h('Evidence supplied with the project')
p('The project includes live audit reports, a redacted test summary and a blank observation sheet. Figures 2 to 4 show the deployed application. The order screenshots use a separate automated test account.')
print(n,round(y),'words',count)
C.save()
