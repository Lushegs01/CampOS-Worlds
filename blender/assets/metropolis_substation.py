"""Original three-bay switchgear for the harbor substation."""
from campos import Kit
from metropolis_props import mats


def switchgear(coll):
    k = Kit('switchgearBank', mats('concrete', 'cabinet_green', 'dark_paint',
                                   'galv', 'steel_bright', 'sign_white', 'sign_yellow'))
    k.box((0, 0, .08), (2.4, 1.4, .16), 'concrete', .018)
    k.box((0, 0, .98), (2.34, 1.18, 1.64), 'dark_paint', .014)
    k.box((0, 0, 1.85), (2.4, 1.36, .10), 'galv', .016)
    for x in (-.77, 0, .77):
        for side in (-1, 1):
            def plate(dx, depth, height, size, material, bevel=0):
                k.box((x + dx, side * depth, height), size, material, bevel)

            plate(0, .605, .98, (.746, .045, 1.56), 'cabinet_green', .012)
            plate(0, .635, .52, (.49, .02, .30), 'dark_paint')
            for row in range(5):
                plate(0, .649, .398 + row * .06, (.51, .033, .027), 'galv')
            plate(-.07, .636, 1.43, (.31, .024, .24), 'dark_paint', .009)
            plate(-.07, .654, 1.45, (.25, .016, .15), 'sign_white')
            k.rod((x - .07, side * .666, 1.40), (x - .14, side * .666, 1.48),
                  .009, 'dark_paint', 6)
            plate(-.07, .636, 1.20, (.21, .014, .058), 'sign_yellow')
            for height in (.84, 1.04):
                plate(.23, .644, height, (.041, .075, .04), 'dark_paint')
            plate(.23, .681, .94, (.037, .032, .233), 'steel_bright', .006)
            for height in (.37, 1.57):
                k.cyl((x - .348, side * .634, height), .021, .108, 'galv', 8)
    return k.finish(coll), (2.4, 1.4, 1.9)


ASSETS = {'switchgearBank': ('Industrial', switchgear)}
