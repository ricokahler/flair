//! Color spaces and the conversions between them.
//!
//! Every matrix, transfer function and epsilon comes from the sample code in
//! CSS Color 4, section 19: <https://drafts.csswg.org/css-color-4/#color-conversion-code>.
//! All conversions pass through XYZ relative to D65.

// The constants keep every digit the specification prints, so they can be
// checked against it.
#![allow(clippy::excessive_precision)]

use crate::Color;
use Space::*;

/// A color space that a color function or `color-mix()` can name.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(crate) enum Space {
    Srgb,
    SrgbLinear,
    DisplayP3,
    XyzD50,
    XyzD65,
    Lab,
    Lch,
    Oklab,
    Oklch,
    Hsl,
    Hwb,
}

/// A color in one space, with `None` for each missing component (`none`).
/// HSL and HWB keep saturation, lightness, whiteness and blackness in 0..=100,
/// and every hue is in degrees, in 0..360.
#[derive(Clone, Copy, Debug)]
pub(crate) struct Coords {
    pub space: Space,
    pub c: [Option<f64>; 3],
    pub alpha: Option<f64>,
}

impl Space {
    /// The space a `<color-space>` identifier names.
    pub(crate) fn named(name: &str) -> Option<Space> {
        Some(match name.to_ascii_lowercase().as_str() {
            "srgb" => Srgb,
            "srgb-linear" => SrgbLinear,
            "display-p3" => DisplayP3,
            "xyz-d50" => XyzD50,
            "xyz" | "xyz-d65" => XyzD65,
            "lab" => Lab,
            "lch" => Lch,
            "oklab" => Oklab,
            "oklch" => Oklch,
            "hsl" => Hsl,
            "hwb" => Hwb,
            _ => return None,
        })
    }

    /// The index of the hue component, in a cylindrical polar space.
    pub(crate) fn hue(self) -> Option<usize> {
        self.analogs().iter().position(|&a| a == 'H')
    }

    /// Each component's category of analogous components (CSS Color 4,
    /// section 13.4): red, green, blue, lightness, colorfulness, hue,
    /// opponent a and opponent b. HWB whiteness and blackness have none.
    fn analogs(self) -> [char; 3] {
        match self {
            Srgb | SrgbLinear | DisplayP3 | XyzD50 | XyzD65 => ['R', 'G', 'B'],
            Lab | Oklab => ['L', 'a', 'b'],
            Lch | Oklch => ['L', 'C', 'H'],
            Hsl => ['H', 'C', 'L'],
            Hwb => ['H', '-', '-'],
        }
    }
}

impl Coords {
    /// This color in `space`. Missing components convert as zero, but the
    /// ones with an analog in `space` stay missing (CSS Color 4, section
    /// 13.4), and a hue that the conversion makes powerless becomes missing.
    pub(crate) fn to(self, space: Space) -> Coords {
        if self.space == space {
            return self;
        }
        let carried = carried(self.space, space, self.c.map(|c| c.is_none()));
        let out = convert(self.space, space, self.c.map(|c| c.unwrap_or(0.0)));
        let c = [0, 1, 2].map(|i| Some(out[i]).filter(|v| !carried[i] && !v.is_nan()));
        Coords {
            space,
            c,
            alpha: self.alpha,
        }
    }

    /// This color in sRGB, with any missing component as zero.
    pub(crate) fn srgb(self) -> Color {
        let srgb = self.to(Srgb);
        let [r, g, b] = srgb.c.map(|c| c.unwrap_or(0.0));
        let a = srgb.alpha.unwrap_or(0.0);
        Color { r, g, b, a }
    }
}

/// Which components stay missing when a color with `missing` components in
/// `from` converts to `to`: each one analogous to a missing component, and
/// the remaining ones when every remaining component of `from` is missing.
fn carried(from: Space, to: Space, missing: [bool; 3]) -> [bool; 3] {
    let (a, b) = (from.analogs(), to.analogs());
    let shared = |x: char| x != '-' && a.contains(&x) && b.contains(&x);
    let rest_missing = (0..3).filter(|&i| !shared(a[i])).all(|i| missing[i]);
    b.map(|x| {
        if shared(x) {
            a.iter().zip(missing).any(|(&y, m)| y == x && m)
        } else {
            rest_missing
        }
    })
}

/// Converts components from one space to another. A hue that becomes
/// powerless is NaN.
pub(crate) fn convert(from: Space, to: Space, c: [f64; 3]) -> [f64; 3] {
    from_xyz(to, to_xyz(from, c))
}

fn to_xyz(space: Space, c: [f64; 3]) -> [f64; 3] {
    match space {
        Srgb => mul(&SRGB_TO_XYZ, c.map(linear)),
        SrgbLinear => mul(&SRGB_TO_XYZ, c),
        DisplayP3 => mul(&P3_TO_XYZ, c.map(linear)),
        XyzD50 => mul(&D50_TO_D65, c),
        XyzD65 => c,
        Lab => mul(&D50_TO_D65, lab_to_xyz(c)),
        Lch => to_xyz(Lab, rectangular(c)),
        Oklab => oklab_to_xyz(c),
        Oklch => oklab_to_xyz(rectangular(c)),
        Hsl => to_xyz(Srgb, hsl_to_rgb(c)),
        Hwb => to_xyz(Srgb, hwb_to_rgb(c)),
    }
}

fn from_xyz(space: Space, xyz: [f64; 3]) -> [f64; 3] {
    match space {
        Srgb => mul(&XYZ_TO_SRGB, xyz).map(gamma),
        SrgbLinear => mul(&XYZ_TO_SRGB, xyz),
        DisplayP3 => mul(&XYZ_TO_P3, xyz).map(gamma),
        XyzD50 => mul(&D65_TO_D50, xyz),
        XyzD65 => xyz,
        Lab => xyz_to_lab(mul(&D65_TO_D50, xyz)),
        Lch => polar(from_xyz(Lab, xyz), 0.0015),
        Oklab => xyz_to_oklab(xyz),
        Oklch => polar(xyz_to_oklab(xyz), 0.000004),
        Hsl => rgb_to_hsl(from_xyz(Srgb, xyz)),
        Hwb => rgb_to_hwb(from_xyz(Srgb, xyz)),
    }
}

type Matrix = [[f64; 3]; 3];

fn mul(m: &Matrix, v: [f64; 3]) -> [f64; 3] {
    m.map(|row| row[0] * v[0] + row[1] * v[1] + row[2] * v[2])
}

pub(crate) fn linear(v: f64) -> f64 {
    if v.abs() <= 0.04045 {
        v / 12.92
    } else {
        v.signum() * ((v.abs() + 0.055) / 1.055).powf(2.4)
    }
}

fn gamma(v: f64) -> f64 {
    if v.abs() > 0.0031308 {
        v.signum() * (1.055 * v.abs().powf(1.0 / 2.4) - 0.055)
    } else {
        12.92 * v
    }
}

const SRGB_TO_XYZ: Matrix = [
    [506752.0 / 1228815.0, 87881.0 / 245763.0, 12673.0 / 70218.0],
    [87098.0 / 409605.0, 175762.0 / 245763.0, 12673.0 / 175545.0],
    [7918.0 / 409605.0, 87881.0 / 737289.0, 1001167.0 / 1053270.0],
];

const XYZ_TO_SRGB: Matrix = [
    [12831.0 / 3959.0, -329.0 / 214.0, -1974.0 / 3959.0],
    [
        -851781.0 / 878810.0,
        1648619.0 / 878810.0,
        36519.0 / 878810.0,
    ],
    [705.0 / 12673.0, -2585.0 / 12673.0, 705.0 / 667.0],
];

const P3_TO_XYZ: Matrix = [
    [
        608311.0 / 1250200.0,
        189793.0 / 714400.0,
        198249.0 / 1000160.0,
    ],
    [
        35783.0 / 156275.0,
        247089.0 / 357200.0,
        198249.0 / 2500400.0,
    ],
    [0.0, 32229.0 / 714400.0, 5220557.0 / 5000800.0],
];

const XYZ_TO_P3: Matrix = [
    [
        446124.0 / 178915.0,
        -333277.0 / 357830.0,
        -72051.0 / 178915.0,
    ],
    [-14852.0 / 17905.0, 63121.0 / 35810.0, 423.0 / 17905.0],
    [11844.0 / 330415.0, -50337.0 / 660830.0, 316169.0 / 330415.0],
];

const D65_TO_D50: Matrix = [
    [
        1.0479297925449969,
        0.022946870601609652,
        -0.05019226628920524,
    ],
    [
        0.02962780877005599,
        0.9904344267538799,
        -0.017073799063418826,
    ],
    [
        -0.009243040646204504,
        0.015055191490298152,
        0.7518742814281371,
    ],
];

const D50_TO_D65: Matrix = [
    [0.955473421488075, -0.02309845494876471, 0.06325924320057072],
    [
        -0.0283697093338637,
        1.0099953980813041,
        0.021041441191917323,
    ],
    [
        0.012314014864481998,
        -0.020507649298898964,
        1.330365926242124,
    ],
];

const D50: [f64; 3] = [0.3457 / 0.3585, 1.0, (1.0 - 0.3457 - 0.3585) / 0.3585];
const EPSILON: f64 = 216.0 / 24389.0;
const KAPPA: f64 = 24389.0 / 27.0;

fn xyz_to_lab(xyz: [f64; 3]) -> [f64; 3] {
    let [x, y, z] = [0, 1, 2].map(|i| match xyz[i] / D50[i] {
        v if v > EPSILON => v.cbrt(),
        v => (KAPPA * v + 16.0) / 116.0,
    });
    [116.0 * y - 16.0, 500.0 * (x - y), 200.0 * (y - z)]
}

fn lab_to_xyz([l, a, b]: [f64; 3]) -> [f64; 3] {
    // Keeping L out of L + 16 preserves precision near black.
    let (l116, a500, b200) = (l / 116.0, a / 500.0, b / 200.0);
    let fy = l116 + 16.0 / 116.0;
    let (fx, fz) = (fy + a500, fy - b200);
    let xyz = [
        match fx.powi(3) {
            v if v > EPSILON => v,
            _ => (l116 + a500) * (116.0 / KAPPA),
        },
        if l > KAPPA * EPSILON {
            ((l + 16.0) / 116.0).powi(3)
        } else {
            l / KAPPA
        },
        match fz.powi(3) {
            v if v > EPSILON => v,
            _ => (l116 - b200) * (116.0 / KAPPA),
        },
    ];
    [0, 1, 2].map(|i| xyz[i] * D50[i])
}

const XYZ_TO_LMS: Matrix = [
    [0.8190224379967030, 0.3619062600528904, -0.1288737815209879],
    [0.0329836539323885, 0.9292868615863434, 0.0361446663506424],
    [0.0481771893596242, 0.2642395317527308, 0.6335478284694309],
];

const LMS_TO_OKLAB: Matrix = [
    [0.2104542683093140, 0.7936177747023054, -0.0040720430116193],
    [1.9779985324311684, -2.4285922420485799, 0.4505937096174110],
    [0.0259040424655478, 0.7827717124575296, -0.8086757549230774],
];

const LMS_TO_XYZ: Matrix = [
    [1.2268798758459243, -0.5578149944602171, 0.2813910456659647],
    [-0.0405757452148008, 1.1122868032803170, -0.0717110580655164],
    [-0.0763729366746601, -0.4214933324022432, 1.5869240198367816],
];

const OKLAB_TO_LMS: Matrix = [
    [1.0, 0.3963377773761749, 0.2158037573099136],
    [1.0, -0.1055613458156586, -0.0638541728258133],
    [1.0, -0.0894841775298119, -1.2914855480194092],
];

fn xyz_to_oklab(xyz: [f64; 3]) -> [f64; 3] {
    mul(&LMS_TO_OKLAB, mul(&XYZ_TO_LMS, xyz).map(f64::cbrt))
}

fn oklab_to_xyz(lab: [f64; 3]) -> [f64; 3] {
    mul(&LMS_TO_XYZ, mul(&OKLAB_TO_LMS, lab).map(|v| v.powi(3)))
}

/// Lab or OKLab to LCH or OKLCH. At or below `epsilon` chroma the hue is
/// powerless: chroma becomes zero and hue NaN.
fn polar([l, a, b]: [f64; 3], epsilon: f64) -> [f64; 3] {
    let chroma = a.hypot(b);
    if chroma <= epsilon {
        return [l, 0.0, f64::NAN];
    }
    [l, chroma, b.atan2(a).to_degrees().rem_euclid(360.0)]
}

fn rectangular([l, c, h]: [f64; 3]) -> [f64; 3] {
    let (sin, cos) = h.to_radians().sin_cos();
    [l, c * cos, c * sin]
}

fn hsl_to_rgb([h, s, l]: [f64; 3]) -> [f64; 3] {
    let (s, l) = (s / 100.0, l / 100.0);
    let f = |n: f64| {
        let k = (n + h / 30.0).rem_euclid(12.0);
        let a = s * l.min(1.0 - l);
        l - a * (k - 3.0).min(9.0 - k).clamp(-1.0, 1.0)
    };
    [f(0.0), f(8.0), f(4.0)]
}

fn rgb_to_hsl(rgb: [f64; 3]) -> [f64; 3] {
    let epsilon = 1.0 / 100000.0;
    let [max, min] = [max(rgb), min(rgb)];
    let light = (max + min) / 2.0;
    let mut sat = if max == min || light.abs() <= epsilon || (1.0 - light).abs() < epsilon {
        0.0
    } else {
        (max - light) / light.min(1.0 - light)
    };
    let mut hue = hue(rgb);
    // Far out of gamut colors give negative saturation: turn the hue instead.
    if sat < 0.0 {
        hue = (hue + 180.0) % 360.0;
        sat = -sat;
    }
    if sat <= epsilon {
        hue = f64::NAN;
        sat = 0.0;
    }
    [hue, sat * 100.0, light * 100.0]
}

fn hwb_to_rgb([h, w, b]: [f64; 3]) -> [f64; 3] {
    let (w, b) = (w / 100.0, b / 100.0);
    if w + b >= 1.0 {
        return [w / (w + b); 3];
    }
    hsl_to_rgb([h, 100.0, 50.0]).map(|c| c * (1.0 - w - b) + w)
}

fn rgb_to_hwb(rgb: [f64; 3]) -> [f64; 3] {
    let (white, black) = (min(rgb), 1.0 - max(rgb));
    let hue = if white + black >= 1.0 - 1.0 / 100000.0 {
        f64::NAN
    } else {
        hue(rgb)
    };
    [hue, white * 100.0, black * 100.0]
}

/// The HSL and HWB hue of an sRGB color in degrees, NaN for a gray.
fn hue(rgb @ [r, g, b]: [f64; 3]) -> f64 {
    let d = max(rgb) - min(rgb);
    let sector = match max(rgb) {
        _ if d == 0.0 => return f64::NAN,
        m if m == r => (g - b) / d + if g < b { 6.0 } else { 0.0 },
        m if m == g => (b - r) / d + 2.0,
        _ => (r - g) / d + 4.0,
    };
    (sector * 60.0) % 360.0
}

fn max([r, g, b]: [f64; 3]) -> f64 {
    r.max(g).max(b)
}

fn min([r, g, b]: [f64; 3]) -> f64 {
    r.min(g).min(b)
}
