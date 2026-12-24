const LIMIT = 8;
//    ^ definition.constant

enum Mood { Calm, Busy }
//   ^ definition.enum

class Lamp {
//    ^ definition.class
    watts = 0;
//  ^ definition.field

    constructor(w) { watts = w; }
//  ^ definition.method

    function toggle() { return watts; }
//           ^ definition.method
}

class DeskLamp extends Lamp {}
//    ^ definition.class
//                     ^ reference.class

function dim(lamp) { lamp.toggle(); }
//       ^ definition.function
//                        ^ reference.call

local shade = dim(Lamp);
//    ^ definition.variable
//            ^ reference.call

class Outer.Inner {
  //        ^ definition.class
}
