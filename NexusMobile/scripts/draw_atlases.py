"""Rebuild the original Ghost Survivor RGBA sprites. Requires Python and Pillow."""
from pathlib import Path
from math import sin, cos, pi
import random
from PIL import Image, ImageDraw

DEST = Path(__file__).resolve().parents[1] / "game/assets/images"
SIZE = 48
INK = "#171225"
EYE = "#ff7c98"
WHITE = "#ffe4c4"


class Cell:
    def __init__(self, seed=0):
        self.im = Image.new("RGBA", (SIZE, SIZE))
        self.d = ImageDraw.Draw(self.im)
        self.rng = random.Random(seed)

    def poly(self, points, color, rim=None):
        self.d.polygon(points, fill=color, outline=rim)

    def line(self, points, color, width=1):
        self.d.line(points, fill=color, width=width)

    def oval(self, box, color, rim=None):
        self.d.ellipse(box, fill=color, outline=rim)

    def rect(self, box, color, rim=None):
        self.d.rectangle(box, fill=color, outline=rim)

    def shard(self, x, y, w, h, colors):
        """A silhouette with a light-cut left face and a dark bevel."""
        dark, mid, light, glint = colors
        self.poly([(x-w,y-h//4),(x,y-h),(x+w,y-h//3),(x+w-1,y),(x,y+3),(x-w+1,y)], dark, INK)
        self.poly([(x-w+1,y-h//4),(x,y-h+2),(x+1,y-1),(x-2,y+1)], mid)
        self.poly([(x,y-h+2),(x+w-1,y-h//3),(x+2,y-2)], light)
        self.line([(x-w+2,y-h//3),(x,y-h+3)], glint)

    def rock(self, x, y, w, h, colors, seed=0):
        rng = random.Random(seed)
        dark, mid, light, glint = colors
        shape = [(x-w,y-1),(x-w+1,y-h//2),(x-w//2,y-h),(x+w//3,y-h+1),
                 (x+w,y-h//2),(x+w,y-1),(x+w//2,y+2),(x-w//2,y+2)]
        self.poly(shape, dark, INK)
        self.poly([shape[1],shape[2],shape[3],(x+w//2,y-h//2),(x-2,y-2),(x-w+2,y-1)], mid)
        self.poly([(x-w+2,y-h//2),(x-w//2,y-h+1),(x+w//3-1,y-h+2),(x-1,y-h//2)], light)
        self.line([(x-w//2,y-h+1),(x,y-h+1)],glint)
        for _ in range(w//2):
            xx,yy=x+rng.randint(-w//2,w//2),y-rng.randint(2,max(2,h//2))
            self.d.point((xx,yy),fill=light)


def face(c, x, y, color=EYE, wide=4):
    c.line([(x-wide-2,y-2),(x-2,y)], INK, 3)
    c.line([(x+1,y),(x+wide+1,y-2)], INK, 3)
    c.line([(x-wide-2,y-1),(x-2,y+1)], color,2)
    c.line([(x+1,y+1),(x+wide+1,y-1)], color,2)
    c.d.point((x-3,y),fill=WHITE)


def wraith(c, f):
    dy=[0,-1,-2,-1][f]; tail=[-2,1,3,0][f]
    p=[(8,31),(11,28),(12,19),(16,12),(22,9),(30,9),(37,14),(40,21),(39,29),(35,33),(32,39),(28,35),(23,40),(20,35),(13+tail,37),(16+tail,32)]
    c.poly([(x,y+dy) for x,y in p],"#665387",INK)
    c.poly([(12,30+dy),(15,18+dy),(22,11+dy),(30,11+dy),(35,16+dy),(36,24+dy),(32,30+dy),(27,31+dy),(22,35+dy),(21,31+dy),(15,34+dy)],"#aa8ac2")
    c.poly([(15,22+dy),(17,16+dy),(23,12+dy),(29,12+dy),(25,15+dy),(20,17+dy),(16,25+dy)],"#dfc6da")
    for x in [22,32]:
        c.oval((x-2,19+dy,x+2,25+dy),"#30253e")
        c.d.point((x,20+dy),fill="#f47ba5")
    c.oval((26,26+dy,29,29+dy),"#61415f")
    c.line([(36,29+dy),(32,33+dy)],"#876d9f")


def bat(c,f):
    t=[0,-5,0,6][f]
    for flip in [False,True]:
        def pt(x,y):return (47-x if flip else x,y)
        c.poly([pt(x,y) for x,y in [(22,24),(16,16+t),(8,12+t),(1,13+t),(4,20+t),(4,29+t),(9,25+t),(13,29+t),(17,26),(21,30)]],"#673054",INK)
        c.poly([pt(x,y) for x,y in [(3,14+t),(9,14+t),(16,18+t),(20,25),(14,23+t),(9,20+t)]],"#b24b86")
        c.line([pt(3,14+t),pt(10,14+t),pt(16,18+t),pt(21,25)],"#d98aab")
        c.line([pt(9,15+t),pt(12,20+t),pt(14,26+t)],"#583054")
    c.poly([(17,14),(22,19),(27,18),(32,13),(30,23),(32,27),(29,33),(24,37),(18,33),(15,26),(18,22)],"#422c59",INK)
    c.poly([(18,16),(22,20),(26,20),(30,16),(28,24),(19,24)],"#81548a")
    face(c,24,25,wide=2)
    c.poly([(20,30),(22,31),(22,33)],WHITE)
    c.poly([(27,31),(29,30),(27,33)],WHITE)


def bones(c,f):
    step=[-2,0,2,0][f]
    c.poly([(16,20),(28,21),(34,28),(32,39),(27,35),(22,40),(16,36)],"#792e41",INK)
    for x,off in [(20,step),(27,-step)]:
        c.line([(x,31),(x+off,36),(x+off-1,41)],INK,4)
        c.line([(x,31),(x+off,36),(x+off-1,40)],"#b7ad98",2)
        c.line([(x+off-2,41),(x+off+2,41)],"#c9baa2",2)
    c.poly([(16,21),(28,21),(30,25),(27,32),(20,32),(16,28)],"#473747",INK)
    for y in [23,26,29]:
        c.line([(18,y),(22,y+1),(26,y),(28,y-1)],"#e4d2b4")
    c.rect((22,22,23,31),"#bba68d")
    c.oval((15,7,30,21),"#d5c5a6",INK)
    c.poly([(17,12),(19,9),(25,8),(27,9),(22,10),(20,12)],"#fff2cd")
    c.rect((20,18,27,21),"#c0ae99")
    for x in [19,25]:
        c.rect((x,14,x+3,16),"#433449")
        c.d.point((x+1,15),fill="#ff6c89")
    c.rect((22,17,23,18),"#68535b")
    c.line([(12,31),(9,11+step)],"#d6e2de",3)
    c.line([(10,28),(15,28)],"#d49a56",2)
    c.line([(13,32),(14,35)],"#71524d",2)
    c.oval((27,22,38,36),"#413c56","#c48d59")
    c.line([(30,25),(34,32),(36,27)],"#a48886")


def mage(c,f):
    dy=[0,-1,-1,0][f]
    c.poly([(12,40),(16,30),(17,24),(13,23),(17,16),(23,8+dy),(31,7+dy),(29,13),(35,20),(33,24),(29,26),(32,34),(35,39),(29,38),(23,41),(19,37)],"#4e354f",INK)
    c.poly([(15,22),(19,16),(24,10+dy),(29,9+dy),(25,14),(21,16),(19,22)],"#a97c9e")
    c.poly([(19,22),(22,17),(28,16),(32,21),(30,25),(22,25)],"#261d32")
    c.line([(22,21),(24,22)],"#ffc985",2)
    c.line([(27,22),(29,20)],"#ffc985",2)
    c.poly([(18,26),(23,28),(28,26),(26,30),(22,32)],"#ba7d9d")
    c.line([(22,31),(19,36),(18,38)],"#8d637e",2)
    c.line([(34,40),(38,16+dy)],"#321f2b",3)
    c.line([(34,39),(38,16+dy)],"#a07b56")
    c.poly([(36,19+dy),(33,15+dy),(36,9+dy),(37,12+dy),(40,7+dy),(42,14+dy),(39,19+dy)],"#b951b6",INK)
    c.poly([(36,16+dy),(38,12+dy),(39,15+dy),(38,18+dy)],"#ffe5bd")


def slime(c,f):
    dy=[0,2,0,-2][f]
    c.poly([(6,34),(8,28+dy),(12,22+dy),(19,17+dy),(28,16+dy),(35,19+dy),(39,26+dy),(42,34),(38,38),(31,37),(25,40),(18,38),(11,38)],"#47324f",INK)
    c.poly([(9,32),(13,24+dy),(20,19+dy),(28,18+dy),(35,21+dy),(38,28+dy),(34,34),(26,35),(16,34)],"#9c537e")
    c.poly([(13,27+dy),(17,22+dy),(23,20+dy),(27,21+dy),(23,23+dy),(18,24+dy)],"#dc8dae")
    c.oval((29,21+dy,32,23+dy),"#c57e9b")
    c.rect((22,28+dy,24,30+dy),INK)
    c.rect((31,27+dy,33,29+dy),INK)
    c.line([(26,33),(28,33)],"#642c50")


def titan(c,f,crystal=False):
    step=[0,1,0,-1][f]
    pal=("#343646","#53526a","#898597","#b7b2b8") if not crystal else ("#233d61","#326690","#4b9fac","#b3efe3")
    for x in [15,31]:
        c.rock(x,41+(step if x==15 else -step),6,8,pal,x)
    c.rock(24,33,12,19,pal)
    for x in [8,39]:
        c.rock(x,25+(step if x==8 else -step),7,10,pal)
        c.rock(x,33+(step if x==8 else -step),5,7,pal)
    c.rock(25,21,8,11,pal)
    face(c,25,17,"#93ffdc" if crystal else "#ffb77d",3)
    c.line([(20,26),(24,29),(28,24)],"#b3fee6" if crystal else "#e1a671",2)
    if crystal:
        for x,y,w,h in [(7,19,4,12),(36,18,4,15),(30,12,3,10),(18,13,3,8)]:
            c.shard(x,y,w,h,pal)


def knight(c,f,king=False,elite=False):
    dy=[0,1,0,-1][f]
    steel=("#2e3043","#454760","#767790","#b0b4c4")
    gold="#d09f63" if king else "#9885ae"
    c.poly([(11,15),(30,13),(36,23+dy),(41,39),(30,35),(25,42),(16,36),(8,40)],"#783e53" if king else "#42334d",INK)
    for x,y in [(18,40+dy),(29,40-dy)]:
        c.rock(x,y,5,8,steel)
    c.rock(24,33,9,17,steel)
    c.poly([(17,22),(24,24),(31,20),(28,28),(23,30),(18,27)],"#676b86",INK)
    c.line([(17,24),(23,27),(31,22)],gold)
    c.rock(14,22,6,7,steel)
    c.rock(33,22,6,7,steel)
    c.poly([(16,9+dy),(23,6+dy),(31,10+dy),(32,17+dy),(26,22+dy),(23,24+dy),(17,19+dy)],"#5b596c",INK)
    c.poly([(17,12+dy),(23,9+dy),(29,11+dy),(23,13+dy),(22,19+dy),(18,17+dy)],"#9792a3")
    c.poly([(17,13+dy),(23,16+dy),(31,12+dy),(30,17+dy),(24,20+dy),(18,17+dy)],"#272134")
    face(c,24,15+dy,"#ffc071" if king else EYE,3)
    for flip in [False,True]:
        def pt(x,y):return (47-x if flip else x,y+dy)
        c.poly([pt(x,y) for x,y in [(17,16),(11,11),(10,4),(12,2),(13,9),(19,11)]],"#5f5266",INK)
        c.line([pt(11,5),pt(13,10),pt(16,12)],"#a296a0")
    if king:
        c.poly([(17,12+dy),(17,6+dy),(21,9+dy),(24,3+dy),(26,9+dy),(31,6+dy),(30,12+dy)],"#cb943f",INK)
        c.line([(19,11+dy),(28,11+dy)],"#ffe19b")
    if elite:
        c.shard(25,9,3,8,("#53245d","#952e80","#ce5795","#ffacbc"))
    c.poly([(5,8),(8,10),(12,28),(9,30),(5,17)],"#8993a8",INK)
    c.line([(6,11),(10,26)],"#d6d5cf")
    c.line([(6,30),(15,28)],gold,2)
    c.line([(10,30),(12,36)],"#845651",3)


def guardian(c,f):
    p=[(4,34),(7,27),(12,23),(13,16),(7,13),(4,6),(7,7),(12,12),(14,11),(12,5),(16,8),(18,13),(21,11),(28,11),(31,14),(36,10),(37,4),(40,3),(39,11),(45,7),(44,12),(37,17),(34,25),(39,28),(44,35),(40,34),(38,38),(33,30),(30,35),(33,43),(27,41),(25,36),(20,37),(16,43),(12,43),(16,34),(16,29),(10,32),(7,38)]
    c.poly(p,"#493849",INK)
    c.poly([(13,21),(18,15),(24,13),(30,15),(32,21),(29,28),(25,34),(19,32),(21,28),(16,26)],"#735445")
    c.line([(26,16),(24,21),(26,25),(22,30)],"#aa7960",2)
    for j in range(17):
        x=c.rng.randint(10,36); y=int(11+abs(x-22)*.25+c.rng.randint(-4,3)) + [0,0,1,0][f]
        c.oval((x-3,y-2,x+3,y+2),"#285246", "#26343c")
        c.line([(x-2,y-1),(x,y-2),(x+2,y-1)],"#52765a")
    face(c,24,21,"#ffd47a")
    c.line([(20,27),(23,26),(25,29),(28,26)],INK,2)


def demon(c,f,final=False):
    t=[0,-2,-1,1][f]
    hot="#ea647b" if not final else "#d673fa"
    metal="#733648" if not final else "#5e406f"
    for flip in [False,True]:
        def pt(x,y):return (47-x if flip else x,y)
        c.poly([pt(x,y) for x,y in [(20,24),(11,12+t),(4,9+t),(1,12+t),(3,13+t),(1,25+t),(6,22+t),(7,29+t),(13,25+t),(16,31)]],metal,INK)
        c.line([pt(3,11+t),pt(9,14+t),pt(17,24)],hot)
        c.line([pt(8,14+t),pt(7,19+t),pt(7,24+t)],"#3c233f")
    c.poly([(14,23),(18,20),(30,20),(35,24),(33,31),(29,30),(32,39),(29,36),(29,43),(24,39),(20,45),(20,39),(15,41),(18,33),(14,34)],"#3c283d",INK)
    c.poly([(17,24),(23,26),(30,22),(28,29),(23,34),(19,30)],metal)
    c.line([(19,26),(23,29),(28,25)],hot)
    c.poly([(14,14),(19,10),(28,9),(34,13),(33,19),(29,22),(24,25),(18,21)],metal,INK)
    for flip in [False,True]:
        def pt(x,y):return (47-x if flip else x,y)
        c.poly([pt(x,y) for x,y in [(19,15),(14,13),(10,8),(11,1),(13,7),(18,10)]],"#504051",INK)
        c.line([pt(12,5),pt(13,9),pt(16,11)],"#b39498")
    face(c,24,16,hot)
    c.line([(22,21),(24,22),(26,20)],"#b591ac")
    if final:
        c.poly([(18,10),(18,5),(21,7),(24,1),(27,7),(31,4),(30,10)],"#c1a264",INK)
        c.shard(24,10,2,5,("#503352","#b85891","#d886cc","#ffddd2"))
        for x in (6,41):
            c.shard(x,35+t,3,7,("#38264c","#8045a7","#b478c9","#f8bfef"))


def undead_king(c,f):
    rise=[0,-1,-2,-1][f]
    # A half-submerged, robed monarch. His crown and crooked sceptre float
    # independently of the robe; the knight instead has boots and a sword.
    c.poly([(8,27),(12,22),(18,19),(28,19),(34,23),(36,32),(39,38),(33,37),
            (32,42),(27,38),(23,45),(21,40),(15,43),(14,39),(7,42),(11,33)],"#584258",INK)
    c.poly([(9,39),(15,26),(18,25),(18,33),(15,38)],"#924e64")
    c.poly([(26,26),(31,24),(33,31),(34,38),(28,33)],"#945065")
    c.line([(13,23),(20,27),(25,29),(32,23)],"#ba9369",2)
    for j in range(3):
        y=29+j*3
        c.line([(19,y),(23,y+1),(27,y-1)],"#b2ac9f")
    c.oval((12,6+rise,31,24+rise),"#c7b6aa",INK)
    c.poly([(14,12+rise),(17,9+rise),(24,8+rise),(26,10+rise),(20,11+rise),(17,14+rise)],"#e0d3bb")
    c.poly([(14,15+rise),(20,16+rise),(20,20+rise),(16,19+rise)],"#35293a")
    c.poly([(24,16+rise),(29,14+rise),(28,19+rise),(24,20+rise)],"#35293a")
    for x,y in [(17,17),(26,17)]:c.d.point((x,y+rise),fill="#a4ffcb")
    c.rect((18,22+rise,26,24+rise),"#b8a59a")
    c.line([(21,21+rise),(22,19+rise),(23,21+rise)],"#6a5261")
    c.poly([(12,11+rise),(10,5+rise),(16,7+rise),(18,2+rise),(22,6+rise),(25,1),(27,6+rise),(32,4+rise),(30,11+rise)],"#bd904d",INK)
    c.line([(13,10+rise),(29,10+rise)],"#ffe0a2")
    c.d.point((23,8+rise),fill="#f395ab")
    c.line([(36,43),(39,12+rise)],"#c7a675",2)
    c.oval((35,8+rise,43,16+rise),"#bf9167",INK)
    c.shard(39,14+rise,3,8,("#27574d","#399882","#72cbad","#cbfee6"))
    c.line([(31,27),(34,29),(38,26)],"#c6b5a3",2)


def emperor(c,f):
    t=[0,-1,0,2][f]
    # Orbital blades fan out behind the emperor's narrow floating mask.
    for flip in [False,True]:
        def pt(x,y):return (47-x if flip else x,y)
        for pts,shade in [
            ([(19,26),(10,24),(3,17+t),(1,6+t),(8,14+t),(15,16),(17,23)],"#644777"),
            ([(16,27),(7,27),(1,24+t),(0,17+t),(7,21+t),(12,21),(17,25)],"#765382"),
            ([(16,29),(8,34),(2,35+t),(7,29+t),(12,27),(17,26)],"#493656")]:
            c.poly([pt(x,y) for x,y in pts],shade,INK)
            c.line([pt(*pts[2]),pt(*pts[4]),pt(*pts[5])],"#b287cb")
    c.poly([(13,23),(17,19),(29,18),(35,23),(33,31),(28,29),(31,39),(27,36),(24,46),(22,39),
            (18,42),(19,32),(15,35)],"#403147",INK)
    c.poly([(16,24),(22,26),(30,22),(32,24),(25,31),(21,31)],"#ac8db4",INK)
    c.shard(24,34+t,3,7,("#532c6d","#9049b6","#db86f2","#f8d7fe"))
    c.poly([(15,10),(21,6),(27,7),(32,10),(30,19),(25,23),(22,24),(16,18)],"#735b82",INK)
    c.poly([(16,12),(22,9),(28,10),(24,13),(23,19),(19,17)],"#9c82aa")
    face(c,24,15,"#fdb5ff",4)
    c.poly([(16,11),(13,4),(18,7),(21,1),(24,5),(27,0),(28,6),(33,3),(31,11)],"#c9a16b",INK)
    c.line([(17,10),(30,10)],"#f9e1ad")
    for x in (4,42):
        c.shard(x,39+t,3,8,("#35304c","#764ea2","#bd91de","#f8d5ff"))


def creature_atlas():
    atl=Image.new("RGBA",(4*SIZE,13*SIZE))
    drawings=[wraith, bat, bones, mage, slime, titan,
              lambda c,f:knight(c,f,elite=True),guardian,
              undead_king,knight,
              lambda c,f:titan(c,f,crystal=True),demon,
              emperor]
    for row,draw in enumerate(drawings):
        for frame in range(4):
            c=Cell(row+60)
            draw(c,frame)
            atl.paste(c.im,(frame*48,row*48))
    return atl


# Ground is deliberately darker than the actors. The same color group is used
# for paths and their cracked edge so an adjacent ground tile reads as a verge.
GROUND = [
    ("#223836","#263c37","#2e433a","#4e4438","#385149","#566349"),
    ("#2d3643","#303843","#323844","#505059","#475260","#59616a"),
    ("#34313a","#39343f","#37313b","#584047","#46424a","#60525b"),
    ("#223440","#233745","#273947","#3b4654","#354a57","#4c6271"),
    ("#3b2c34","#3f3036","#412e35","#584039","#4c353d","#77453c"),
    ("#2b273a","#2c2a3c","#332a41","#48394e","#41354f","#64516d"),
]
ROCK = [
    ("#31383a","#55534b","#737361","#909276"),
    ("#30323e","#535763","#78818a","#a2a59e"),
    ("#35323e","#56505b","#807380","#a89aa1"),
    ("#243b50","#3b6279","#5593aa","#91c7d4"),
    ("#352d36","#57404a","#80505a","#ad6b66"),
    ("#382b48","#574768","#826994","#b695c0"),
]
CRYSTAL = ("#284a68","#41789a","#74bacb","#c0f4ef")
RIFT = ("#4d345e","#744e88","#a36cba","#eec1f8")


def ground(world,variant):
    c=Cell(320+world*37+variant)
    base=GROUND[world][variant]; mid,light=GROUND[world][4:6]
    c.rect((0,0,47,47),base)
    if world in (1,2) or (world==5 and variant==3):
        # Cobbles in the cemetery, dressed masonry in the castle.
        w,h=(12,8) if world==1 else (16,12)
        for row in range(-1,48//h+1):
            for col in range(-1,48//w+1):
                x=col*w+(row%2)*(w//2); y=row*h
                c.line([(x+1,y),(x+w-3,y),(x+w-1,y+1),(x+w-1,y+h-3)],base)
                if world==2 and variant==3:
                    c.rect((x+1,y+1,x+w-2,y+h-1),"#57404a")
                    c.line([(x+2,y+h-2),(x+w-2,y+1)],"#62454a")
                else:
                    shades={1:("#343b46","#39404a","#424953"),2:("#3c3741","#423d47","#463f49"),5:("#44374e","#483b54","#4a3d56")}[world]
                    c.poly([(x+2,y+1),(x+w-3,y+1),(x+w-1,y+3),(x+w-2,y+h-2),(x+2,y+h-1),(x,y+h-3)],c.rng.choice(shades))
                    c.line([(x+2,y+2),(x+w-4,y+2)],mid)
    for _ in range(88):
        x,y=c.rng.randrange(48),c.rng.randrange(48)
        w,h=c.rng.choice([(1,1),(2,1),(3,1),(3,2),(4,2)])
        # patterned low-contrast flecks don't steal contrast from drops.
        col=c.rng.choice((base,mid,mid,light))
        if c.rng.random()<.75:
            a=Image.new("RGB",(1,1),base).getpixel((0,0));b=Image.new("RGB",(1,1),col).getpixel((0,0))
            col=tuple((v*3+z)//4 for v,z in zip(a,b))
        c.rect((x,y,x+w-1,y+h-1),col)
    if world==0 and variant!=3:
        for _ in range(4):
            x,y=c.rng.randrange(48),c.rng.randrange(48)
            c.line([(x-2,y-2),(x,y),(x+1,y-3)],mid)
    if world in (3,4,5) and variant==2:
        x,y=c.rng.randrange(9,25),c.rng.randrange(3,12)
        col=["#5a8494","#94533f","#69537f"][world-3]
        c.line([(x,y),(x-2,y+5),(x+2,y+8),(x-1,y+10),(x+2,y+13)],mid,2)
        c.line([(x,y+4),(x+2,y+8),(x+5,y+8)],col)
    return c.im


def tree(c,x,y,dead=False):
    wood=("#382e36","#584241","#7b5b4a","#a58459")
    # Forked trunk, roots and cracked bark visible beneath a tiered crown.
    c.poly([(x-14,y),(x-6,y-5),(x-3,y-16),(x-7,y-21),(x-14,y-25),(x-16,y-32),
            (x-12,y-28),(x-6,y-26),(x-6,y-32),(x-3,y-29),(x-1,y-23),(x+1,y-30),
            (x-1,y-38),(x+3,y-35),(x+5,y-27),(x+11,y-30),(x+14,y-37),(x+15,y-29),
            (x+10,y-24),(x+6,y-20),(x+5,y-12),(x+7,y-6),(x+14,y-2),(x+19,y),
            (x+10,y+1),(x+3,y-2),(x-1,y+2),(x-4,y),(x-12,y+2)],wood[0],INK)
    c.poly([(x-9,y),(x-4,y-6),(x-1,y-17),(x-3,y-24),(x+1,y-20),(x+4,y-23),
            (x+2,y-13),(x+1,y-5),(x-1,y-1)],wood[1])
    c.line([(x-9,y-1),(x-4,y-5),(x-1,y-15)],wood[2])
    c.line([(x+5,y-8),(x+8,y-4),(x+14,y-2)],wood[1],2)
    c.line([(x+10,y-25),(x+14,y-30)],wood[2])
    if dead:
        c.line([(x-12,y-26),(x-18,y-25),(x-21,y-28)],wood[0],2)
        c.line([(x+4,y-19),(x+15,y-20),(x+20,y-24)],wood[0],2)
        for j in range(11):
            xx=x+c.rng.randrange(-14,14);yy=y+c.rng.randrange(-1,3)
            c.line([(xx,yy),(xx+2,yy)],"#65564e")
        return
    for xx,yy,r in [(-12,-24,8),(11,-25,10),(-6,-32,10),(5,-34,9),(-10,-28,7),(0,-26,13)]:
        xx+=x; yy+=y
        c.oval((xx-r,yy-r//2-2,xx+r,yy+r//2+4),"#192c31")
        c.oval((xx-r,yy-r//2-3,xx+r-1,yy+r//2),"#2b4440")
        for _ in range(30):
            ax,ay=c.rng.randint(-r,r),c.rng.randint(-r//2,r//2)
            if (ax/r)**2+(ay/(r*.62))**2>1: continue
            col=c.rng.choice(("#344e45","#3a5649","#426350","#526e54")) if ay<1 else "#314a43"
            c.line([(xx+ax-2,yy+ay),(xx+ax+1,yy+ay)],col)


def mushrooms(c,x,y):
    for dx,dy,s in [(-9,1,4),(0,-2,7),(9,2,3)]:
        xx=x+dx; yy=y+dy
        c.rect((xx-1,yy-s,xx+1,yy),"#baae9a",INK)
        c.oval((xx-s,yy-s*2,xx+s,yy-s//2),"#9d629c",INK)
        c.line([(xx-s+2,yy-s-2),(xx-1,yy-2*s+2),(xx+1,yy-2*s+2)],"#e7a4cb")
        c.line([(xx-1,yy-s//2),(xx+s-2,yy-s//2-1)],"#684663")
        c.d.point((xx+2,yy-s-2),fill="#f7cde2")


def memorial(c,x,y,world,statue=False):
    dark,mid,light,glint=ROCK[world]
    c.poly([(x-14,y),(x-14,y-4),(x-10,y-7),(x+9,y-7),(x+14,y-4),(x+14,y)],dark,INK)
    c.line([(x-12,y-4),(x+10,y-4)],light)
    if statue:
        c.poly([(x-7,y-7),(x-5,y-15),(x-2,y-19),(x-4,y-26),(x-7,y-31),(x-5,y-35),
                (x+2,y-36),(x+6,y-30),(x+4,y-21),(x+8,y-13),(x+8,y-7)],mid,INK)
        c.poly([(x-4,y-31),(x-4,y-34),(x+1,y-35),(x+4,y-31),(x+1,y-32),(x-3,y-30)],light)
        c.line([(x-3,y-27),(x+1,y-26),(x+2,y-28)],dark,2)
        c.line([(x,y-22),(x-3,y-12),(x-5,y-9)],light,2)
        c.line([(x+2,y-21),(x+4,y-11)],dark,2)
    else:
        c.poly([(x-10,y-7),(x-10,y-27),(x-7,y-32),(x,y-35),(x+6,y-32),(x+10,y-27),(x+10,y-7)],mid,INK)
        c.line([(x-9,y-9),(x-9,y-26),(x-6,y-31),(x,y-33),(x+6,y-31)],light,2)
        c.line([(x-2,y-27),(x-2,y-16)],dark,2)
        c.line([(x-6,y-23),(x+3,y-23)],dark,2)
        c.line([(x-4,y-12),(x+4,y-12)],dark)
        c.line([(x+8,y-20),(x+5,y-17),(x+7,y-14),(x+5,y-11)],dark)


def pillar(c,x,y,world,broken=False):
    dark,mid,light,hi=ROCK[world]
    c.poly([(x-11,y-2),(x-11,y-6),(x-6,y-9),(x+7,y-9),(x+12,y-5),(x+11,y),(x-7,y+1)],dark,INK)
    c.line([(x-9,y-5),(x+9,y-5)],light)
    for i in range(4 if broken else 6):
        xx=x-(1 if i%2 else 0);yy=y-7-i*5
        c.poly([(xx-7,yy),(xx-7,yy-4),(xx-4,yy-6),(xx+7,yy-5),(xx+8,yy),(xx+5,yy+1)],mid,INK)
        c.line([(xx-6,yy-4),(xx+1,yy-4)],light)
        c.rect((xx+4,yy-3,xx+6,yy-1),dark)
    top=y-26 if broken else y-36
    c.poly([(x-9,top+1),(x-9,top-4),(x-5,top-3),(x-2,top-7),(x+1,top-3),
            (x+6,top-5),(x+9,top-3),(x+8,top+2)],mid,INK)
    c.line([(x-8,top-3),(x-5,top-2),(x-2,top-6)],hi)


def brazier(c,x,y,world):
    dark,mid,light,hi=ROCK[world]
    c.oval((x-8,y-4,x+8,y),dark,INK)
    c.rect((x-3,y-15,x+3,y-3),mid,INK)
    c.line([(x-2,y-12),(x-2,y-5)],light)
    c.poly([(x-9,y-20),(x+9,y-20),(x+6,y-14),(x+1,y-12),(x-5,y-14)],"#705049",INK)
    c.line([(x-8,y-20),(x+8,y-20)],"#ce9a58",2)
    c.poly([(x-6,y-22),(x-6,y-27),(x-3,y-25),(x-2,y-32),(x+1,y-37),
            (x+2,y-29),(x+5,y-32),(x+6,y-27),(x+4,y-21)],"#db7752")
    c.poly([(x-3,y-22),(x-3,y-25),(x,y-28),(x+1,y-31),(x+2,y-25),(x+1,y-22)],"#ffce76")


def terrain_object(world,col):
    c=Cell(world*238+col)
    if col==7:
        if world==0: mushrooms(c,24,38)
        elif world==1:
            for x,y in [(16,38),(27,35),(32,40)]:
                c.rect((x-1,y-7,x+1,y), "#cbbda1")
                c.line([(x,y-8),(x+1,y-11)],"#f9c775",2)
        elif world in (2,4): brazier(c,24,42,world)
        else:
            p=CRYSTAL if world==3 else RIFT
            for x,y,r in [(16,37,3),(26,34,4),(32,37,2)]: c.shard(x,y,r,r*3,p)
        return c.im
    if world==0:
        if col==4:tree(c,23,42)
        if col==5:
            tree(c,24,42,dead=True); mushrooms(c,14,42)
        if col==6:
            for x,y,w,h in [(10,39,8,7),(32,36,12,10),(21,34,13,17)]: c.rock(x,y,w,h,ROCK[world],x)
            for i in range(20):
                x=c.rng.randint(10,27);y=c.rng.randint(19,24);c.line([(x,y),(x+2,y)],"#687459")
    elif world==1:
        if col==4: memorial(c,24,42,1)
        if col==5: tree(c,24,43,dead=True)
        if col==6: memorial(c,24,42,1,statue=True)
    elif world==2:
        if col==4: pillar(c,23,43,2)
        if col==5:
            pillar(c,15,42,2,broken=True);pillar(c,35,37,2,broken=True)
        if col==6:
            c.poly([(7,39),(8,9),(12,5),(35,5),(40,9),(41,39)],"#302634",INK)
            c.rect((12,13,36,39),"#211d28")
            for x in (12,35):
                c.line([(x,40),(x,12),(x+(-4 if x>20 else 4),8)],"#82717a",3)
            for x in (17,21,25,29,33):
                c.line([(x,12),(x,34)],"#504856",2)
                c.d.point((x,35),fill="#928289")
            c.line([(15,17),(34,17)],"#5a535e",3)
            c.line([(15,26),(34,26)],"#5a535e",3)
    elif world==3:
        for x,y,r,h in ({4:[(13,35,5,15),(31,33,8,27),(20,37,6,16)],5:[(13,37,9,17),(32,35,7,11),(21,30,7,22)],6:[(12,38,5,22),(34,34,6,18),(24,36,7,34)]}[col]):
            c.shard(x,y,r,h,CRYSTAL)
    elif world==4:
        for x,y,w,h in ({4:[(12,39,9,13),(34,36,9,15),(24,34,11,25)],5:[(12,37,7,11),(32,35,12,14),(20,36,9,15)],6:[(10,38,8,15),(33,37,10,17),(21,34,8,29)]}[col]):
            c.rock(x,y,w,h,ROCK[world],x)
            c.line([(x+1,y-h+6),(x-2,y-h//2),(x+2,y-5),(x,y-2)],"#bb6343")
        if col==5:
            c.oval((9,23,33,30),"#543238",INK)
            c.oval((13,24,29,28),"#db7047")
            c.line([(16,25),(22,25)],"#ffb774")
    else:
        if col==4:
            c.oval((12,35,37,42),"#292435")
            c.shard(24,31,10,29,RIFT)
            c.line([(16,21),(23,24),(30,19)],"#dda0dd")
        if col==5:
            c.poly([(6,24),(18,17),(36,20),(42,27),(34,33),(27,43),(22,36),(15,38),(11,30)],"#49384f",INK)
            c.poly([(6,24),(18,17),(35,20),(41,26),(29,29),(16,28)],"#81718b",INK)
            c.line([(11,24),(19,20),(31,21)],"#baa5bd")
            c.shard(24,23,4,12,RIFT)
        if col==6:
            pillar(c,14,42,5,broken=True);pillar(c,35,42,5,broken=True)
            c.line([(9,18),(13,11),(20,7),(28,7),(34,11),(38,17)],"#51405c",5)
            c.line([(12,18),(16,12),(21,10),(27,10),(33,14),(35,18)],"#bd7ccc")
    return c.im


def terrain_atlas():
    atlas=Image.new("RGBA",(8*SIZE,6*SIZE))
    for world in range(6):
        for col in range(8):
            tile=ground(world,col) if col<4 else terrain_object(world,col)
            atlas.paste(tile,(col*48,world*48))
    return atlas


def panorama(tiles):
    scene=Image.new("RGB",(640,320))
    d=ImageDraw.Draw(scene)
    rng=random.Random(197)
    for y in range(320):
        b=sin(y/350*pi)
        d.line([(0,y),(640,y)],fill=(round(24+36*b),round(22+19*b),round(46+35*b)))
    for _ in range(175):
        x,y=rng.randrange(640),rng.randrange(150)
        d.point((x,y),fill=rng.choice(("#77758c","#ad96af","#9b93a8")))
    # Eclipsed moon with concentric atmospheric bands and a sparse crater field.
    cx,cy=480,79
    for r in range(67,45,-1):
        a=(67-r)/22
        col=(int(41+18*a),int(34+13*a),int(62+18*a))
        d.ellipse((cx-r,cy-r,cx+r,cy+r),outline=col)
    d.ellipse((cx-44,cy-44,cx+44,cy+44),fill="#c6a6b0")
    for _ in range(160):
        x,y=rng.randrange(-41,42),rng.randrange(-41,42)
        if x*x+y*y<39**2:
            d.line([(cx+x,cy+y),(cx+x+2,cy+y)],fill="#ba9bad")
    d.ellipse((cx-61,cy-52,cx+32,cy+39),fill="#493c5c")
    for _ in range(27):
        x,y=rng.randrange(-90,630),rng.randrange(46,145)
        d.line([(x,y),(x+rng.randint(12,77),y)],fill="#4f405d")
    # Distant peaks and conifers in successively deeper silhouettes.
    for layer in range(3):
        points=[(-10,320)]; j=0
        while j<660:
            h=156+layer*22+22*sin(j/40+layer)+13*sin(j/22)
            points.append((j,int(h-rng.randint(0,13))))
            j+=rng.randrange(7,15)
        points.append((665,320))
        d.polygon(points,fill=("#56455e","#443952","#373449")[layer])
    def pine(x,y,s,col):
        d.line([(x,y-s),(x,y)],fill=col,width=2)
        for i in range(4):
            yy=y-s+i*s//6; width=(i+1)*s//10
            d.polygon([(x,yy),(x+width,yy+s//3),(x,yy+s//4),(x-width,yy+s//3)],fill=col)
    for j in range(115):
        x=rng.randrange(640); y=int(187+24*sin(x/44));pine(x,y,rng.randrange(14,40),"#343344")
    # Aqueduct and towers, with rooms visible through openings.
    for start,end,y in [(0,177,190),(382,640,201)]:
        for x in range(start,end,30):
            d.polygon([(x,y),(x+29,y),(x+29,y+40),(x+23,y+38),(x+23,y+17),
                       (x+19,y+12),(x+11,y+12),(x+6,y+18),(x+6,y+42),(x,y+45)],fill="#343040")
            d.line([(x,y+1),(x+28,y+1)],fill="#6c5868")
            if x%3: d.line([(x+8,y+5),(x+19,y+5)],fill="#4b4052")
    for x,y,w in [(37,149,23),(122,158,16),(389,148,22),(561,130,26),(613,153,19)]:
        d.rectangle((x,y,x+w,218),fill="#3e3547")
        for yy in range(y+3,217,5):
            for xx in range(x+1,x+w,8):
                d.line([(xx,yy),(min(x+w,xx+rng.randrange(3,8)),yy)],fill=rng.choice(("#4f4050","#534455","#453a4c")))
        for j in range(0,w,7):d.rectangle((x+j,y-5,x+j+3,y),fill="#44394b")
        d.line([(x,y+1),(x+w,y+1)],fill="#786175")
        for j in range(2):
            d.rectangle((x+4+j*9,y+9,x+6+j*9,y+17),fill="#261e32")
        d.point((x+5,y+15),fill="#dc956b")
    def place(tile,x,y,w,h,dim=1.0):
        img=tile.resize((w,h),Image.Resampling.NEAREST)
        if dim!=1:
            a=img.getchannel("A")
            img=img.point(lambda v:int(v*dim)); img.putalpha(a)
        scene.paste(img,(x,y),img)
    tree_tile=tiles.crop((192,0,240,48))
    for layer in range(3):
        for _ in range(52):
            x=rng.randrange(-50,640);y=215+layer*19+rng.randrange(18)
            s=28+layer*12+rng.randrange(22)
            place(tree_tile,x,y-s//2,s,s,.68+layer*.1)
    # Broken gateway on a paved terrace in the foreground.
    d.polygon([(220,320),(387,263),(550,246),(639,256),(639,320)],fill="#514155")
    for yy in range(252,320,6):
        xx=round(550-(yy-246)*3.9)
        d.line([(xx,yy),(639,yy)],fill="#3d3548")
        for x in range(max(0,xx+int(yy%4)*7),640,19):
            d.line([(x,yy+1),(x-3,yy+5)],fill="#403448")
    for x,y,s in [(545,182,72),(615,167,91),(381,228,48)]:
        place(tiles.crop((192,96,240,144)),x,y,s,s,.93)
    for x,y,s in [(398,252,27),(576,230,34)]:
        place(tiles.crop((336,96,384,144)),x,y,s,s)
    for _ in range(29):
        x,y=rng.randrange(640),rng.randrange(195,301)
        d.point((x,y),fill=rng.choice(("#ba9e76","#948f70","#c6b481")))
    for x,y,s in [(-41,239,102),(13,271,85),(593,267,94)]:
        place(tree_tile,x,y,s,s,.67)
    return scene


def build_visuals(dest=DEST):
    dest.mkdir(parents=True,exist_ok=True)
    creatures=creature_atlas()
    tiles=terrain_atlas()
    creatures.save(dest/"creatures.png",optimize=True)
    tiles.save(dest/"terrain.png",optimize=True)
    panorama(tiles).save(dest/"panorama.webp",quality=93,method=6)


if __name__=="__main__":
    build_visuals()
