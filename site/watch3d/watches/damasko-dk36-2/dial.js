// The dial: a raised matt black middle and, a step down, the sunken scale ring; the white print; the raised lume (eight
// hour bars, the wedge at 12, the big 3, 6 and 9); day and date in two bevelled windows below 3 o'clock.
// All shapes are [R] from the maker's front picture (31.7 px/mm), turned back by its 0.4 degrees; [E] marks an estimate.
import * as THREE from '../../vendor/three.module.js';
import { lathe, planarUV, merge, arc, polyArea, rng, BRUSH_TILE, DEG } from '../../kit/geo.js';
import { mmCanvas } from '../../kit/type.js';
import { sansPath } from './glyphs.js';
import { D } from './dims.js';
import { COL } from './finish.js';

const HALF = 15.95;                                      // half-extent of the painted canvases, mm
const EDGE = 16.15;                                      // the scale ring runs on under the steel ring
const STEP = { round: 0.15, foot: 14.4 };                // the rounded edge of the raised middle and where it lands
const CROSS = { w: 0.21, in: 2.0, x: 9.19, y: 4.19 };
const STROKE = { w: 0.225, r0: 14.52, r1: 15.54 };       // minute strokes
const BLOCK = { w: 0.775, r0: 14.51, r1: 15.45 };        // the blocks on the scale at 12, 3, 6 and 9
const FIGURE_R = 15.03;                                  // middle of the scale's figures
const HIGH = 0.28;                                       // [E] the lume stands this far off the dial
// NOT IN DIMS: the windows, outer edge of the bevel. The research file ends the date at x 11.05; the picture has 11.42.
const WINDOWS = { day: [2.90, 8.26], date: [8.44, 11.42], y: [-3.04, -0.91], bevel: 0.18, drop: 0.14 };
const DISC = { z: D.dialZ - 0.25, x: 5.53, dateX: 9.9, y: -2.045, cap: 1.29, figures: 1.38, tracking: 0.17, close: 0 };
const LIFT = { dial: 2.1, scale: 1.85, disc: 1.7 };       // the stage's tone curve swallows darks: this much more paint shows the picture's 26 to 30 of 255
const DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

// Outlines, mm on the dial, as SVG paths: straight runs and single curves fitted to the picture (0.005 mm on average).
const LOGO = {
  D: 'M-3.52 6.781L-2.982 6.781C-2.789 6.781 -2.562 6.725 -2.434 6.583C-2.326 6.462 -2.307 6.319 -2.307 6.191C-2.307 6.007 -2.35 5.873 -2.459 5.742C-2.573 5.606 -2.825 5.505 -3.003 5.505L-3.522 5.505C-3.571 5.505 -3.562 5.535 -3.562 5.542C-3.562 5.554 -3.534 5.603 -3.495 5.608C-3.431 5.616 -3.4 5.607 -3.4 5.705L-3.4 6.58C-3.4 6.636 -3.444 6.66 -3.498 6.669C-3.53 6.675 -3.562 6.708 -3.562 6.732C-3.562 6.755 -3.521 6.781 -3.52 6.781ZM-3.198 6.545C-3.198 6.6 -3.165 6.666 -3.114 6.666L-3.029 6.666C-2.923 6.666 -2.748 6.623 -2.668 6.547C-2.551 6.438 -2.535 6.292 -2.535 6.162C-2.535 6.008 -2.582 5.812 -2.715 5.716C-2.781 5.668 -2.937 5.616 -3.029 5.616C-3.121 5.616 -3.198 5.663 -3.198 5.758L-3.198 6.545Z', A: 'M-1.935 6.529C-1.872 6.529 -1.874 6.512 -1.859 6.47L-1.605 5.755C-1.579 5.684 -1.55 5.666 -1.488 5.622C-1.478 5.615 -1.433 5.582 -1.433 5.573C-1.433 5.543 -1.464 5.521 -1.484 5.521L-1.816 5.521C-1.816 5.521 -1.859 5.552 -1.859 5.567C-1.859 5.606 -1.834 5.622 -1.816 5.643C-1.804 5.656 -1.798 5.675 -1.811 5.701C-1.837 5.754 -1.832 5.821 -1.919 5.821L-2.087 5.821C-2.115 5.821 -2.156 5.759 -2.172 5.701C-2.177 5.68 -2.162 5.633 -2.136 5.628C-2.12 5.625 -2.086 5.61 -2.086 5.567C-2.086 5.547 -2.11 5.521 -2.131 5.521L-2.38 5.521C-2.411 5.521 -2.435 5.545 -2.435 5.573C-2.435 5.627 -2.403 5.604 -2.372 5.628C-2.326 5.664 -2.303 5.704 -2.283 5.755L-2 6.47C-1.994 6.486 -1.948 6.529 -1.935 6.529ZM-1.99 6.211L-1.905 5.95L-2.084 5.95L-1.99 6.211Z', M: 'M-1.332 6.513L-1.091 6.513C-1.064 6.513 -1.043 6.483 -1.034 6.464L-.772 5.888L-.5 6.464C-.497 6.469 -.465 6.515 -.449 6.515L-.237 6.515C-.231 6.515 -.176 6.497 -.176 6.472C-.176 6.424 -.219 6.424 -.228 6.416C-.275 6.379 -.297 6.375 -.296 6.345L-.275 5.722C-.273 5.66 -.251 5.642 -.205 5.625C-.199 5.623 -.156 5.606 -.156 5.584C-.156 5.547 -.19 5.52 -.205 5.52L-.554 5.52C-.565 5.52 -.603 5.551 -.603 5.584C-.603 5.614 -.573 5.626 -.551 5.626C-.51 5.627 -.482 5.677 -.483 5.722L-.496 6.219L-.778 5.577C-.793 5.544 -.787 5.535 -.831 5.535C-.847 5.535 -.867 5.555 -.876 5.577L-1.14 6.208L-1.164 5.704C-1.166 5.661 -1.113 5.627 -1.111 5.626C-1.067 5.61 -1.034 5.596 -1.034 5.569C-1.034 5.542 -1.053 5.52 -1.091 5.52L-1.362 5.52C-1.362 5.52 -1.413 5.545 -1.413 5.569C-1.413 5.591 -1.388 5.619 -1.371 5.626C-1.332 5.643 -1.294 5.666 -1.291 5.704L-1.244 6.355C-1.242 6.384 -1.303 6.402 -1.327 6.413C-1.377 6.434 -1.38 6.445 -1.38 6.472C-1.38 6.476 -1.334 6.513 -1.332 6.513Z', S: 'M1.302 6.545C1.347 6.545 1.395 6.522 1.446 6.51C1.476 6.502 1.485 6.489 1.5 6.451C1.501 6.449 1.522 6.328 1.522 6.321C1.522 6.291 1.511 6.257 1.479 6.257C1.441 6.257 1.42 6.29 1.405 6.321C1.384 6.366 1.343 6.428 1.271 6.428C1.195 6.428 1.134 6.376 1.134 6.305C1.134 6.237 1.232 6.194 1.271 6.166C1.361 6.1 1.376 6.095 1.461 6.039C1.506 6.009 1.566 5.931 1.566 5.862C1.566 5.735 1.559 5.682 1.441 5.577C1.41 5.549 1.286 5.508 1.22 5.508C1.191 5.508 1.057 5.523 1.047 5.527C.997 5.546 .955 5.59 .949 5.628L.915 5.801C.915 5.82 .961 5.859 .966 5.859C1.011 5.859 1.017 5.824 1.03 5.801C1.052 5.763 1.062 5.714 1.1 5.676C1.121 5.654 1.186 5.616 1.204 5.616C1.304 5.616 1.367 5.664 1.367 5.753C1.367 5.834 1.253 5.885 1.22 5.918C1.184 5.956 1.096 5.982 1.041 6.039C.994 6.087 .937 6.183 .937 6.248C.937 6.32 .998 6.436 1.041 6.462C1.126 6.515 1.208 6.545 1.302 6.545Z', K: 'M1.667 6.523L2.007 6.523C2.025 6.523 2.057 6.497 2.057 6.472C2.057 6.456 2.016 6.432 1.996 6.42C1.954 6.394 1.944 6.384 1.944 6.335L1.944 6.249C1.944 6.163 1.953 6.135 1.973 6.135C2.01 6.135 2.031 6.161 2.049 6.182L2.185 6.332C2.205 6.355 2.262 6.407 2.205 6.429C2.196 6.432 2.173 6.438 2.173 6.472C2.173 6.492 2.218 6.523 2.229 6.523L2.527 6.523C2.528 6.523 2.581 6.493 2.581 6.472C2.581 6.449 2.514 6.417 2.496 6.412C2.463 6.404 2.417 6.396 2.375 6.356L2.134 6.128L2.403 5.759C2.434 5.717 2.476 5.676 2.533 5.653C2.559 5.643 2.6 5.629 2.6 5.573C2.6 5.555 2.541 5.528 2.528 5.528L2.328 5.528C2.324 5.528 2.289 5.55 2.273 5.569L1.996 5.919C1.996 5.919 2.013 5.957 1.965 5.957C1.963 5.957 1.949 5.951 1.949 5.919L1.949 5.744C1.949 5.686 1.966 5.652 2.007 5.639C2.038 5.629 2.068 5.625 2.068 5.592C2.068 5.572 2.023 5.528 2.005 5.528L1.667 5.528C1.638 5.528 1.614 5.548 1.614 5.573C1.614 5.595 1.65 5.635 1.681 5.639C1.697 5.641 1.74 5.676 1.74 5.713L1.74 6.332C1.74 6.333 1.71 6.405 1.667 6.42C1.652 6.425 1.614 6.452 1.614 6.472C1.614 6.494 1.653 6.523 1.667 6.523Z', O: 'M3.085 6.544C3.224 6.544 3.373 6.479 3.476 6.364C3.548 6.283 3.586 6.141 3.586 6.034C3.586 5.891 3.535 5.785 3.443 5.668C3.37 5.574 3.206 5.506 3.085 5.506C2.944 5.506 2.782 5.564 2.691 5.687C2.639 5.758 2.584 5.925 2.584 6.021C2.584 6.147 2.609 6.275 2.695 6.364C2.807 6.479 2.926 6.544 3.085 6.544ZM3.075 6.434C3.142 6.434 3.222 6.388 3.262 6.321C3.311 6.24 3.352 6.076 3.352 6.005C3.352 5.913 3.319 5.797 3.277 5.713C3.247 5.653 3.156 5.615 3.089 5.615C3.017 5.615 2.937 5.691 2.904 5.748C2.856 5.827 2.819 5.947 2.819 6.048C2.819 6.16 2.824 6.237 2.88 6.321C2.925 6.389 2.979 6.434 3.075 6.434Z',
  emblem: 'M-.416 8.636L.063 8.636C.15 8.636 .318 8.583 .38 8.534C.491 8.446 .536 8.322 .536 8.192C.536 8.061 .498 7.917 .398 7.824C.318 7.749 .118 7.649 .053 7.649L-.431 7.649C-.452 7.649 -.477 7.677 -.477 7.694C-.477 7.709 -.446 7.754 -.416 7.751C-.385 7.748 -.343 7.785 -.343 7.824L-.343 8.44C-.343 8.501 -.35 8.495 -.412 8.534C-.442 8.552 -.463 8.565 -.463 8.595C-.463 8.607 -.416 8.636 -.416 8.636ZM-.134 8.451C-.134 8.47 -.107 8.526 -.075 8.526L-.002 8.526C.07 8.526 .183 8.465 .202 8.438C.28 8.325 .307 8.295 .307 8.17C.307 8.071 .277 7.929 .207 7.858C.161 7.811 .058 7.766 -.002 7.766C-.101 7.766 -.134 7.809 -.134 7.88L-.134 8.451Z',
};
const BIG = {
  three: ['M11.726 .624L12.405 .624C12.396 .735 12.424 .858 12.426 .971C12.428 1.053 12.488 1.127 12.555 1.127L13.338 1.127C13.399 1.127 13.493 1.011 13.493 .905L13.493 .63C13.493 .443 13.372 .387 13.26 .387L12.52 .387L12.52 -.137L13.338 -.137C13.468 -.137 13.522 -.288 13.522 -.372C13.522 -.573 13.557 -.648 13.493 -.877C13.484 -.908 13.425 -.993 13.338 -.993L12.583 -.993C12.456 -.993 12.425 -.923 12.412 -.803C12.396 -.661 12.394 -.579 12.378 -.426L11.714 -.426C11.69 -.471 11.703 -.595 11.703 -.595C11.703 -.864 11.777 -1.13 11.876 -1.289C12.013 -1.508 12.288 -1.558 12.489 -1.558L13.404 -1.558C13.656 -1.558 13.991 -1.503 14.126 -1.22C14.249 -.962 14.249 -.768 14.249 -.506C14.249 -.226 14.181 -.046 13.954 .152C14.139 .347 14.215 .485 14.215 .764C14.215 .954 14.245 1.228 13.954 1.547C13.89 1.618 13.628 1.692 13.404 1.692L12.603 1.692C12.365 1.692 12.086 1.656 11.937 1.474C11.727 1.218 11.732 .903 11.726 .624Z'],
  six: ['M1.169 -11.877L.494 -11.877C.519 -11.764 .483 -11.636 .47 -11.561C.454 -11.463 .37 -11.443 .331 -11.443L-.323 -11.443C-.391 -11.443 -.493 -11.524 -.508 -11.591C-.545 -11.763 -.56 -11.928 -.56 -12.097C-.56 -12.152 -.551 -12.255 -.508 -12.255C-.367 -12.255 -.411 -12.22 -.292 -12.193C-.235 -12.18 -.067 -12.177 -.008 -12.177L.553 -12.177C.723 -12.177 1.006 -12.228 1.143 -12.438C1.263 -12.62 1.279 -12.879 1.279 -13.099C1.279 -13.387 1.266 -13.604 1.068 -13.896C.954 -14.063 .62 -14.147 .402 -14.147L-.409 -14.147C-.651 -14.147 -.944 -14.058 -1.075 -13.805C-1.256 -13.457 -1.273 -13.012 -1.273 -12.611C-1.273 -12.103 -1.286 -11.561 -1.016 -11.161C-.892 -10.979 -.607 -10.888 -.35 -10.888L.494 -10.888C.724 -10.888 .948 -11 1.068 -11.208C1.167 -11.38 1.187 -11.669 1.169 -11.877Z',
    'M-.361 -12.727L.347 -12.727C.524 -12.727 .576 -12.882 .576 -13.053C.576 -13.203 .584 -13.301 .545 -13.455C.523 -13.543 .397 -13.588 .329 -13.588L-.33 -13.588C-.411 -13.588 -.491 -13.514 -.504 -13.455C-.538 -13.306 -.576 -13.102 -.576 -12.948C-.576 -12.826 -.526 -12.727 -.361 -12.727Z'],
  nine: ['M-14.203 -.653L-13.557 -.653C-13.526 -.765 -13.552 -.843 -13.506 -.962C-13.465 -1.068 -13.412 -1.056 -13.35 -1.056L-12.658 -1.056C-12.61 -1.056 -12.46 -.984 -12.444 -.884C-12.428 -.781 -12.391 -.596 -12.391 -.457C-12.391 -.376 -12.373 -.299 -12.511 -.299C-12.525 -.299 -12.611 -.353 -12.658 -.361C-12.703 -.368 -12.796 -.391 -12.86 -.391L-13.506 -.391C-13.677 -.391 -13.915 -.347 -14.028 -.231C-14.27 .016 -14.239 .395 -14.239 .696C-14.239 .944 -14.195 1.175 -14.066 1.358C-13.918 1.567 -13.632 1.636 -13.408 1.636L-12.549 1.636C-12.278 1.636 -12.009 1.513 -11.858 1.224C-11.697 .915 -11.676 .526 -11.676 .207C-11.676 -.277 -11.652 -.793 -11.858 -1.216C-11.971 -1.447 -12.29 -1.615 -12.511 -1.615L-13.408 -1.615C-13.638 -1.615 -13.862 -1.596 -14.028 -1.418C-14.21 -1.223 -14.221 -.902 -14.203 -.653Z',
    'M-13.342 1.081L-12.713 1.081C-12.598 1.081 -12.489 1.054 -12.459 .901C-12.42 .702 -12.395 .522 -12.395 .299C-12.395 .203 -12.628 .155 -12.636 .155L-13.342 .155C-13.417 .155 -13.491 .21 -13.505 .299C-13.521 .406 -13.533 .485 -13.533 .601C-13.533 .75 -13.532 .843 -13.5 .984C-13.49 1.03 -13.367 1.081 -13.342 1.081Z'],
};
// The scale's figures about their own middle, with the left and right edge of the ink.
const DIGIT = {
  0: ['M0 .509C.064 .509 .156 .49 .202 .439C.255 .381 .272 .301 .272 .22L.272 -.22C.272 -.293 .265 -.38 .202 -.439C.129 -.507 .073 -.509 0 -.509C-.082 -.509 -.141 -.502 -.202 -.439C-.256 -.383 -.272 -.294 -.272 -.22L-.272 .22C-.272 .287 -.249 .391 -.202 .439C-.147 .495 -.075 .509 0 .509ZM0 .334C.043 .334 .066 .311 .066 .208L.066 -.208C.066 -.313 .036 -.334 0 -.334C-.055 -.334 -.066 -.208 -.066 -.208L-.066 .208C-.066 .306 -.019 .334 0 .334Z', -0.272, 0.272],
  1: ['M.08 .502L.211 .502L.211 -.498L0 -.498L0 .179L-.205 .179L-.219 .327C-.093 .363 -.069 .353 -.001 .413C.044 .453 .032 .484 .08 .502Z', -0.219, 0.211],
  2: ['M-.264 .151C-.267 .26 -.26 .314 -.201 .413C-.17 .467 -.061 .514 .025 .514C.203 .514 .305 .413 .305 .236C.305 .185 .28 .094 .273 .084C.095 -.166 .111 -.095 .037 -.202C.002 -.252 -.024 -.266 -.024 -.325L.294 -.325L.294 -.505L-.264 -.505C-.268 -.413 -.243 -.274 -.201 -.202C-.154 -.12 -.11 -.067 .037 .084C.075 .123 .092 .2 .092 .2C.092 .263 .09 .334 .031 .334C-.036 .334 -.053 .307 -.053 .236L-.053 .151L-.264 .151Z', -0.264, 0.305],
  3: ['M-.271 .197C-.285 .282 -.232 .425 -.209 .446C-.134 .515 -.06 .516 -.006 .516C.145 .516 .26 .417 .26 .283C.26 .166 .237 .13 .174 .031C.27 -.033 .279 -.07 .279 -.2C.279 -.378 .188 -.514 -.006 -.514C-.194 -.514 -.288 -.418 -.288 -.2L-.266 -.142L-.102 -.142L-.102 -.2C-.102 -.253 -.085 -.337 -.022 -.337C.073 -.337 .068 -.274 .068 -.2C.068 -.102 .066 -.063 -.037 -.057C-.037 -.057 -.08 -.047 -.102 -.033L-.102 .123C.01 .151 .055 .104 .055 .283C.055 .333 .004 .34 -.02 .34C-.06 .34 -.078 .311 -.078 .27L-.08 .197L-.271 .197Z', -0.288, 0.279],
  4: ['M-.002 .496L.217 .496L.217 -.12L.303 -.12L.303 -.298L.223 -.298L.223 -.496L.042 -.496L.042 -.298L-.298 -.298L-.298 -.136L-.002 .496ZM.042 .246L.042 -.118L-.133 -.118L.042 .246Z', -0.298, 0.303],
  5: ['M-.251 .513L.24 .513L.24 .344L-.087 .344L-.096 .188C-.066 .19 .014 .213 .021 .213C.222 .213 .283 .07 .283 -.123C.283 -.341 .234 -.504 -.002 -.504C-.179 -.504 -.282 -.434 -.282 -.188L-.265 -.146L-.094 -.146C-.073 -.243 -.104 -.326 -.002 -.326C.078 -.326 .075 -.222 .075 -.149C.075 -.083 .076 .031 -.002 .031C-.036 .031 -.083 .008 -.096 -.032L-.277 -.032L-.251 .513Z', -0.282, 0.283],
};
const FIGURES = { 5: '5', 10: '10', 20: '20', 25: '25', 35: '35', 40: '40', 50: '50', 55: '55' };
const GAP = { 1: 0.31, 2: 0.205 };                       // room after a 1 and a 2; 0.185 after the others

// The small lettering is written with a round pen: centre lines, "x,y,r" with r the rounding of a corner, lines parted by
// ";", from the left stem's foot. The same letters, smaller, make "Made in" and "Germany".
const PEN = {
  M: '0,0 0,.735 .07,.735 .385,0 .7,.735 .77,.735 .77,0',
  a: '.015,.4 .05,.505,.11 .42,.505,.14 .42,0;.42,.28 0,.28,.13 0,0,.13 .42,0',
  n: '0,.505 0,0;0,.39 .07,.505,.15 .46,.505,.17 .46,0',
  u: '0,.505 0,0,.165 .36,0,.17 .44,.12;.44,.505 .44,0',
  f: '0,0 0,.735,.15 .155,.735;-.065,.505 .16,.505',
  k: '0,.735 0,0;0,.34 .1,.34 .315,.505;.1,.34 .39,0',
  t: '0,.615 0,0,.125 .285,0,.09 .3,.095;-.065,.505 .268,.505',
  r: '0,.505 0,0;0,.39 .08,.505,.14 .42,.505,.17 .44,.36',
  A: '0,0 .272,.735 .336,.735 .608,0;.075,.205 .533,.205',
  o: '0,.25 0,.505,.155 .405,.505,.155 .405,0,.155 0,0,.155 0,.25',
  m: '0,.505 0,0;0,.39 .09,.505,.15 .43,.505,.16 .43,0;.43,.39 .52,.505,.15 .858,.505,.16 .858,0',
  i: '0,.505 0,0;0,.725 0,.726',
  d: '.47,.735 .47,0 0,0,.16 0,.505,.16 .47,.505',
  e: '0,.25 .41,.25 .41,.505,.17 0,.505,.17 0,0,.17 .41,0,.05 .42,.06',
  G: '.58,.54 .54,.735,.15 0,.735,.17 0,0,.17 .58,0,.13 .58,.32 .33,.32',
  y: '0,.505 .215,-.02;.42,.505 .17,-.2,.08 0,-.2',
};
// each letter and where its left stem stands
const LINES = [
  { y: -6.41, pen: 0.118, at: [['M', -3.095], ['a', -2.135], ['n', -1.505], ['u', -0.833], ['f', -0.13], ['a', 0.208], ['k', 0.847], ['t', 1.496], ['u', 2.006], ['r', 2.658]] },
  { y: -7.505, pen: 0.118, at: [['A', -2.727], ['u', -1.922], ['t', -1.209], ['o', -0.727], ['m', -0.12], ['a', 0.911], ['t', 1.588], ['i', 2.107], ['k', 2.345]] },
  // round the foot of the dial: x is measured along a circle of radius r
  { r: 14.086, pen: 0.088, sx: 0.6, sy: 0.59, at: [['M', -3.97], ['a', -3.345], ['d', -2.954], ['e', -2.53], ['i', -1.837], ['n', -1.685],
    ['G', 1.413], ['e', 1.902], ['r', 2.293], ['m', 2.698], ['a', 3.357], ['n', 3.748], ['y', 4.15]] },
];

// ---------------------------------------------------------------------------------------------------- raised blocks

/** Points of an SVG path of M, L, C and Z for slab(): [x, y, r], r the rounding of a corner, none where it runs smooth. */
export function trace(d, r = 0.04, steps = 9) {
  const t = d.match(/[MLCZ]|-?[\d.]+/g), segs = [];
  let p = null, first = null;
  for (let i = 0; i < t.length;) {
    const k = t[i++], q = () => [+t[i++], +t[i++]];
    if (k === 'M') p = first = q();
    else if (k === 'L') { const b = q(); segs.push([p, b]); p = b; } else if (k === 'C') { const s = [p, q(), q(), q()]; segs.push(s); p = s[3]; } else if (Math.hypot(p[0] - first[0], p[1] - first[1]) > 1e-6) segs.push([p, first]);
  }
  const way = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]), far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  // direction at a segment's start or end, past a handle of no length
  const start = s => way(s[0], s.find(q => far(q, s[0]) > 1e-4)), end = s => { const l = s[s.length - 1]; return way([...s].reverse().find(q => far(q, l) > 1e-4), l); };
  const out = [], corners = [];
  segs.forEach((s, i) => {
    const turn = Math.abs(Math.atan2(Math.sin(start(s) - end(segs[(i || segs.length) - 1])), Math.cos(start(s) - end(segs[(i || segs.length) - 1]))));
    if (turn > 0.2) { corners.push(s[0]); out.push([...s[0], r]); } else out.push([...s[0]]);
    if (s.length === 4) for (let k = 1; k < steps; k++) {
      const u = k / steps, v = 1 - u;
      out.push([0, 1].map(c => v * v * v * s[0][c] + 3 * v * v * u * s[1][c] + 3 * v * u * u * s[2][c] + u * u * u * s[3][c]));
    }
  });
  return out.filter(q => q[2] != null || corners.every(c => far(c, q) > 0.1));
}

/** Rounds the corners and gives each point its outward normal; a rounded corner keeps its centre for the insets. */
function outline(pts, hole) {
  const src = (polyArea(pts) > 0) === !hole ? pts : [...pts].reverse(), n = src.length, V = [];
  src.forEach((p, i) => {
    const r = p[2];
    if (!r) { V.push({ x: p[0], y: p[1] }); return; }
    const a = src[(i + n - 1) % n], b = src[(i + 1) % n];
    let ax = a[0] - p[0], ay = a[1] - p[1], bx = b[0] - p[0], by = b[1] - p[1];
    const la = Math.hypot(ax, ay), lb = Math.hypot(bx, by); ax /= la; ay /= la; bx /= lb; by /= lb;
    const half = Math.acos(Math.max(-1, Math.min(1, ax * bx + ay * by))) / 2, out = bx * ay - by * ax > 0 ? 1 : -1;   // 1: an outer corner
    const d = Math.min(r / Math.tan(half), la * 0.48, lb * 0.48), rr = d * Math.tan(half), ml = Math.hypot(ax + bx, ay + by), mx = (ax + bx) / ml, my = (ay + by) / ml;
    const cx = p[0] + mx * rr / Math.sin(half), cy = p[1] + my * rr / Math.sin(half), s0 = Math.atan2(p[1] + ay * d - cy, p[0] + ax * d - cx);
    let da = Math.atan2(p[1] + by * d - cy, p[0] + bx * d - cx) - s0; da = Math.atan2(Math.sin(da), Math.cos(da));
    const m = Math.max(4, Math.ceil(rr * Math.abs(da) / 0.05));
    for (let k = 0; k <= m; k++) {
      const t = s0 + da * k / m, ux = Math.cos(t), uy = Math.sin(t);
      V.push({ x: cx + rr * ux, y: cy + rr * uy, nx: ux * out, ny: uy * out, c: out > 0 ? { cx, cy, r: rr, bx: mx / Math.sin(half), by: my / Math.sin(half) } : null });
    }
  });
  const m = V.length;
  V.forEach((v, i) => {
    if (v.nx != null) return;
    const a = V[(i + m - 1) % m], b = V[(i + 1) % m], la = Math.hypot(v.x - a.x, v.y - a.y) || 1, lb = Math.hypot(b.x - v.x, b.y - v.y) || 1;
    const nx = (v.y - a.y) / la + (b.y - v.y) / lb, ny = -(v.x - a.x) / la - (b.x - v.x) / lb, l = Math.hypot(nx, ny) || 1;
    v.nx = nx / l; v.ny = ny / l;
  });
  return V;
}
const inset = (v, d) => {
  if (!v.c || d < v.c.r) return [v.x - v.nx * d, v.y - v.ny * d];
  return [v.c.cx + v.c.bx * (d - v.c.r), v.c.cy + v.c.by * (d - v.c.r)];       // past its centre a round corner is a sharp one
};

/**
 * A raised block from z0 to z1 with rounded top edges. shapes: [outline, ...holes], points as trace() gives them.
 * edge and holeEdge: how far the rounding reaches in; fall: how far it comes down; crown: the lean of the flat top's
 * light toward its edges, degrees, as on a face polished slightly round. at(x, y) may give a point its own { crown, room }:
 * room is the half width there, and the rounding stays well inside it.
 */
export function slab(shapes, z0, z1, { edge = 0.08, holeEdge = edge, fall = edge, crown = 0, steps = 4, at = null } = {}) {
  const P = [], N = [], U = [], I = [], caps = [];
  const put = (x, y, z, nx, ny, nz) => { P.push(x, y, z); N.push(nx, ny, nz); U.push(x / BRUSH_TILE, y / BRUSH_TILE); return P.length / 3 - 1; };
  shapes.forEach((pts, s) => {
    const V = outline(pts, s > 0), n = V.length, base = P.length / 3;
    // row 0 is the foot of the side; then the rounding, from upright to the lean of the top: [inset, height, out, up]
    const row = (v, k) => {
      if (!k) return [0, z0, 1, 0];
      const own = at && !s ? at(v.x, v.y) : {}, e = Math.min(s ? holeEdge : edge, 0.75 * (own.room ?? 9)), t = Math.atan2(fall, e * Math.tan((own.crown ?? crown) * DEG)) * (k - 1) / steps;
      const c = Math.cos(t) / e, q = Math.sin(t) / fall, l = Math.hypot(c, q);
      return [e * (1 - Math.cos(t)), z1 - fall + fall * Math.sin(t), c / l, q / l];
    };
    for (let k = 0; k < steps + 2; k++) for (const v of V) { const [d, z, h, up] = row(v, k), [x, y] = inset(v, d); put(x, y, z, v.nx * h, v.ny * h, up); }
    for (let k = 0; k < steps + 1; k++) for (let i = 0; i < n; i++) { const a = base + k * n + i, b = base + k * n + (i + 1) % n; I.push(a, b, b + n, a, b + n, a + n); }
    // the ring of the flat top: corners that have run together count once
    const top = [], lip = V.map(v => row(v, steps + 1)), p = V.map((v, i) => inset(v, lip[i][0]));
    for (let i = 0; i < n;) {
      let j = i; while (j + 1 < n && Math.hypot(p[j + 1][0] - p[i][0], p[j + 1][1] - p[i][1]) < 1e-5) j++;
      const m = (i + j) >> 1, v = V[m], [, z, h, up] = lip[m]; top.push([p[i][0], p[i][1], z, v.nx * h, v.ny * h, up]); i = j + 1;
    }
    caps.push({ top, foot: V.map(v => [v.x, v.y, z0, 0, 0, -1]) });
  });
  const face = (key, up) => {
    const rings = caps.map(c => c[key].map(p => new THREE.Vector2(p[0], p[1]))), all = caps.flatMap(c => c[key]), id = all.map(p => put(...p));
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(rings[0], rings.slice(1))) {
      const A = all[a], B = all[b], C = all[c], ccw = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]) > 0;
      if (ccw === up) I.push(id[a], id[b], id[c]); else I.push(id[a], id[c], id[b]);
    }
  };
  face('top', true); face('foot', false);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  return g;
}

const BARS = [1, 2, 4, 5, 7, 8, 10, 11];
const BAR = [[-0.4, 11.83, 0.05], [0.4, 11.83, 0.05], [0.4, 14.16, 0.05], [-0.4, 14.16, 0.05]];
const WEDGE = [[-1, 14.2, 0.05], [-1.44, 13.81, 0.06], [-0.657, 10.57, 0.32], [0.657, 10.57, 0.32], [1.44, 13.81, 0.06], [1, 14.2, 0.05]];

function lumeGeo() {
  const z0 = D.dialZ - 0.03, z1 = D.dialZ + HIGH, edge = { edge: 0.09 }, list = [];
  for (const h of BARS) { const g = slab([BAR], z0, z1, edge); g.rotateZ(-h * 30 * DEG); list.push(g); }
  list.push(slab([WEDGE], z0, z1, edge));
  for (const d of Object.values(BIG)) list.push(slab(d.map(p => trace(p)), z0, z1, edge));
  return merge(list);
}

// --------------------------------------------------------------------------------------------------------- the plate

function plateGeo() {
  const z = D.dialZ, flat = D.dialStepR - 0.12, segs = 240, { y, bevel: b, drop } = WINDOWS, wins = [WINDOWS.day, WINDOWS.date];
  const ring = arc(0, 0, flat, 0, 2 * Math.PI, segs).slice(0, segs);
  const shape = new THREE.Shape(ring.map(p => new THREE.Vector2(p[0], p[1])));
  for (const [x0, x1] of wins) shape.holes.push(new THREE.Path([[x0, y[0]], [x0, y[1]], [x1, y[1]], [x1, y[0]]].map(p => new THREE.Vector2(p[0], p[1]))));
  const top = new THREE.ShapeGeometry(shape); top.translate(0, 0, z);
  // over the rounded edge, down to the scale ring and out under the steel ring; listed from the outside in
  const r = STEP.round, a = D.dialStepR + r, f = STEP.foot, s = D.scaleZ;
  const step = lathe([[[EDGE, s], [f + 0.12, s], [f + 0.05, s + 0.008], [f + 0.012, s + 0.04], [a + 0.01, s + 0.09], ...arc(D.dialStepR, z - r, r, 0, Math.PI / 2, 6), [flat + 0.04, z], [flat, z]]], { segs });
  // the windows: a bevel all round, its outer edge just broken, then an upright wall down past the discs
  const P = [], N = [], U = [], I = [];
  const quad = (p, n, uv) => { const k = P.length / 3; p.forEach((v, i) => { P.push(...v); N.push(...n[i]); const [u, w] = uv ? uv[i] : v; U.push(0.5 + u / (2 * HALF), 0.5 + w / (2 * HALF)); }); I.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  const l = Math.hypot(b, drop), low = DISC.z - 0.03;
  for (const [x0, x1] of wins) {
    const at = (d, h) => [[x0 + d, y[0] + d, h], [x1 - d, y[0] + d, h], [x1 - d, y[1] - d, h], [x0 + d, y[1] - d, h]];
    const e = 0.025, A = at(0, z), B = at(e, z - e * drop / b), C = at(b, z - drop), E = at(b, low), dark = at(b + 0.2, 0), inn = [[0, 1], [-1, 0], [0, -1], [1, 0]];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4, [nx, ny] = inn[i], up = [0, 0, 1], lean = [nx * drop / l, ny * drop / l, b / l], side = [nx, ny, 0];
      quad([A[i], A[j], B[j], B[i]], [up, up, lean, lean]);
      quad([B[i], B[j], C[j], C[i]], [lean, lean, lean, lean]);
      quad([C[i], C[j], E[j], E[i]], [side, side, side, side], [dark[i], dark[j], dark[j], dark[i]]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  return merge([planarUV(top, HALF), planarUV(step, HALF), g]);
}

// --------------------------------------------------------------------------------------------------------- the print

/** One letter of the round pen from the origin of the current transform. */
function letter(x, ch) {
  for (const line of PEN[ch].split(';')) {
    const p = line.split(' ').map(t => t.split(',').map(Number)), n = p.length;
    x.beginPath(); x.moveTo(p[0][0], p[0][1]);
    for (let i = 1; i < n - 1; i++) x.arcTo(p[i][0], p[i][1], p[i + 1][0], p[i + 1][1], p[i][2] || 0);
    x.lineTo(p[n - 1][0], p[n - 1][1]); x.stroke();
  }
}

/** The dial is a little darker close round the raised lume, which keeps the light off it. */
function shade(x, tone) {
  const dark = (path, turn = 0) => { x.save(); x.rotate(turn); x.fill(path, 'evenodd'); x.stroke(path); x.restore(); };
  const poly = (pts) => { const p = new Path2D(); pts.forEach(([a, b]) => p.lineTo(a, b)); p.closePath(); return p; };
  x.save(); x.fillStyle = x.strokeStyle = tone; x.lineWidth = 0.1; x.lineJoin = 'round';
  x.shadowColor = tone; x.shadowBlur = 0.32 * x.getTransform().a;      // the blur is in canvas pixels
  for (const h of BARS) dark(poly(BAR), -h * 30 * DEG);
  dark(poly(WEDGE)); for (const d of Object.values(BIG)) dark(new Path2D(d.join('')));
  x.restore();
}

/** Everything painted on the plate, in the four paints of `ink`: once for the colours, once for the roughness. */
function paint(x, ink) {
  const fill = (d, dx = 0, dy = 0) => { x.save(); x.translate(dx, dy); x.fill(new Path2D(d), 'evenodd'); x.restore(); };
  const box = (w, r0, r1, deg) => { x.save(); x.rotate(-deg * DEG); x.beginPath(); x.roundRect(-w / 2, r0, w, r1 - r0, 0.025); x.fill(); x.restore(); };
  x.fillStyle = ink.scale; x.fillRect(-HALF - 1, -HALF - 1, 2 * HALF + 2, 2 * HALF + 2);
  x.fillStyle = ink.dial; x.beginPath(); x.arc(0, 0, STEP.foot, 0, 2 * Math.PI); x.fill();
  const [y0, y1] = WINDOWS.y;
  for (const [x0, x1] of [WINDOWS.day, WINDOWS.date]) {
    x.fillStyle = ink.bevel; x.fillRect(x0, y0, x1 - x0, y1 - y0);
    x.fillStyle = ink.wall; x.fillRect(x0 + 0.2, y0 + 0.2, x1 - x0 - 0.4, y1 - y0 - 0.4);
  }
  if (ink.shade) shade(x, ink.shade);
  x.fillStyle = x.strokeStyle = ink.print; x.lineCap = x.lineJoin = 'round';
  box(CROSS.w, CROSS.in, CROSS.y, 0); box(CROSS.w, CROSS.in, CROSS.y, 180); box(CROSS.w, CROSS.in, CROSS.x, 90); box(CROSS.w, CROSS.in, CROSS.x, 270);
  for (let m = 0; m < 60; m++) {
    if (m % 5) box(STROKE.w, STROKE.r0, STROKE.r1, m * 6);
    else if (m % 15 === 0) box(BLOCK.w, BLOCK.r0, BLOCK.r1, m * 6);
    else {
      const list = [...FIGURES[m]].map(c => DIGIT[c]); let w = 0; const at = [];
      list.forEach((g, i) => { at.push(w - g[1]); w += g[2] - g[1] + (i < list.length - 1 ? GAP[FIGURES[m][i]] || 0.185 : 0); });
      x.save(); x.rotate(-m * 6 * DEG); x.translate(0, FIGURE_R); if (m > 15 && m < 45) x.rotate(Math.PI);
      list.forEach((g, i) => fill(g[0], at[i] - w / 2)); x.restore();
    }
  }
  // the emblem: an eight-sided frame of even width round a D
  x.save(); x.translate(0, 8.1425); x.lineWidth = 0.108; x.lineJoin = 'miter'; x.beginPath();
  for (const [a, b] of [[0.47, 0.806], [0.813, 0.473], [0.813, -0.473], [0.47, -0.806], [-0.47, -0.806], [-0.813, -0.473], [-0.813, 0.473], [-0.47, 0.806]]) x.lineTo(a, b);
  x.closePath(); x.stroke(); x.restore(); x.lineJoin = 'round';
  fill(LOGO.emblem, -0.009);
  for (const [c, dx] of [['D', 0], ['A', 0], ['M', 0], ['A', 2.308], ['S', 0], ['K', 0], ['O', 0]]) fill(LOGO[c], dx - 0.016);
  for (const l of LINES) for (const [c, u] of l.at) {
    x.save();
    if (l.r) { x.rotate((u + 0.14) / l.r); x.translate(-0.14, -l.r); x.scale(l.sx, l.sy); x.lineWidth = l.pen / l.sx; } else { x.translate(u, l.y); x.lineWidth = l.pen; }
    letter(x, c); x.restore();
  }
}

/** A paint times k in brightness. */
const lift = (hex, k) => `#${new THREE.Color(hex).multiplyScalar(k).getHexString()}`;

/** The print is smooth: where the paint is white the grain is taken off. */
function smoothPrint(material) {
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace(
      'mapN.xy *= normalScale;', 'mapN.xy *= normalScale * (1.0 - 0.92 * smoothstep(0.08, 0.4, diffuseColor.g));'));
  };
  return material;
}

/** Tileable normal map of the matt lacquer: soft pebbles, about eight to the millimetre as on the picture. */
function grainMap(size, seed) {
  const r = rng(seed), h = new Float32Array(size * size);
  const noise = (radius, weight) => {
    let a = new Float32Array(size * size), b = new Float32Array(size * size); for (let i = 0; i < a.length; i++) a[i] = r() - 0.5;
    for (let pass = 0; pass < 4; pass++) {       // two box blurs each way, wrapped
      for (let v = 0; v < size; v++) {
        let s = 0; for (let k = -radius; k <= radius; k++) s += a[v * size + ((k + size) % size)];
        for (let u = 0; u < size; u++) { b[u * size + v] = s; s += a[v * size + ((u + radius + 1) % size)] - a[v * size + ((u - radius + size) % size)]; }
      }
      [a, b] = [b, a];
    }
    let q = 0; for (const v of a) q += v * v; q = weight * radius / Math.sqrt(q / a.length); for (let i = 0; i < a.length; i++) h[i] += a[i] * q;
  };
  noise(4, 1); noise(1, 0.35);
  const d = new Uint8Array(size * size * 4), H = (u, v) => h[((v + size) % size) * size + ((u + size) % size)];
  for (let v = 0; v < size; v++) for (let u = 0; u < size; u++) {
    const dx = (H(u + 1, v) - H(u - 1, v)) / 2, dy = (H(u, v + 1) - H(u, v - 1)) / 2, l = Math.hypot(dx, dy, 1), k = (v * size + u) * 4;
    d[k] = (-dx / l * 0.5 + 0.5) * 255; d[k + 1] = (-dy / l * 0.5 + 0.5) * 255; d[k + 2] = (1 / l * 0.5 + 0.5) * 255; d[k + 3] = 255;
  }
  const t = new THREE.DataTexture(d, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

// ----------------------------------------------------------------------------------------------------- day and date

function discs(aniso) {
  const x0 = WINDOWS.day[0] - 0.1, x1 = WINDOWS.date[1] + 0.1, y0 = WINDOWS.y[0] - 0.1, y1 = WINDOWS.y[1] + 0.1, w = 2048, k = w / (x1 - x0), h = Math.round((y1 - y0) * k);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'), map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = aniso;
  const g = new THREE.PlaneGeometry(x1 - x0, y1 - y0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, DISC.z);
  planarUV(g, HALF);                                     // as the plate, so both share one grain; the card's own place is set here
  map.repeat.set(2 * HALF / (x1 - x0), 2 * HALF / (y1 - y0)); map.offset.set((-HALF - x0) / (x1 - x0), (-HALF - y0) / (y1 - y0));
  let shown = '';
  const show = (date) => {
    const day = DAYS[date.getDay()], n = String(date.getDate()), key = day + n;
    if (key === shown) return;
    shown = key;
    x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = lift(COL.disc, LIFT.disc); x.fillRect(0, 0, w, h);
    x.setTransform(k, 0, 0, -k, -x0 * k, y1 * k); x.fillStyle = COL.print; x.beginPath();
    sansPath(x, day, DISC.cap, (u, v) => [DISC.x + u, DISC.y - DISC.cap / 2 + v], { tracking: DISC.tracking });
    sansPath(x, n, DISC.figures, (u, v) => [DISC.dateX + u, DISC.y - DISC.figures / 2 + v], { tracking: DISC.close });
    x.fill('evenodd');
    // the shade the plate throws on the discs: deep under the top edge, less at the sides
    for (const [a, b] of [WINDOWS.day, WINDOWS.date]) {
      const l = a + WINDOWS.bevel, q = b - WINDOWS.bevel, t = WINDOWS.y[1] - WINDOWS.bevel, f = WINDOWS.y[0] + WINDOWS.bevel;
      for (const [gx, gy, reach, deep] of [[0, -1, 0.26, 0.8], [1, 0, 0.18, 0.55], [-1, 0, 0.18, 0.55], [0, 1, 0.1, 0.35]]) {
        const ox = gx > 0 ? l : gx < 0 ? q : 0, oy = gy < 0 ? t : gy > 0 ? f : 0, s = x.createLinearGradient(ox, oy, ox + gx * reach, oy + gy * reach);
        s.addColorStop(0, `rgba(0,0,0,${deep})`); s.addColorStop(0.45, `rgba(0,0,0,${deep * 0.4})`); s.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = s; x.fillRect(l - 0.05, f - 0.05, q - l + 0.1, t - f + 0.1);
      }
    }
    map.needsUpdate = true;
  };
  return { g, map, show };
}

export async function buildDial({ M, F, report }) {
  const group = new THREE.Group(), aniso = M.maxAniso || 8, own = [];
  group.name = 'dial';
  const add = (g, m, name, cast) => { const o = new THREE.Mesh(g, m); o.name = name; o.receiveShadow = true; o.castShadow = !!cast; group.add(o); };
  const canvas = (size, ink) => { const { c, x } = mmCanvas(size, HALF); paint(x, ink); const t = new THREE.CanvasTexture(c); t.anisotropy = aniso; own.push(t); return t; };

  const map = canvas(4096, { dial: lift(COL.dial, LIFT.dial), scale: lift(COL.scale, LIFT.scale), bevel: '#262627', wall: '#0c0c0d', print: COL.print, shade: '#121213' }); map.colorSpace = THREE.SRGBColorSpace;
  // green is the roughness: lacquer dead matt, the windows' bevels a little smoother, print between
  const rough = v => `rgb(0,${Math.round(v * 255)},0)`, surface = canvas(2048, { dial: rough(0.94), scale: rough(0.92), bevel: rough(0.6), wall: rough(0.9), print: rough(0.85) });
  const grain = grainMap(512, 362); grain.repeat.set(2 * HALF / 3.2, 2 * HALF / 3.2); grain.anisotropy = aniso;
  const face = smoothPrint(new THREE.MeshPhysicalMaterial({ name: 'matt black dial', map, roughnessMap: surface, roughness: 1, metalness: 0, specularIntensity: 0.3, normalMap: grain, normalScale: new THREE.Vector2(0.17, 0.17) }));
  add(plateGeo(), face, 'dial plate');
  add(lumeGeo(), F.lume, 'raised lume', true);

  const { g, map: card, show } = discs(aniso);
  const paper = smoothPrint(new THREE.MeshPhysicalMaterial({ name: 'day and date discs', map: card, roughness: 0.92, metalness: 0, specularIntensity: 0.3, normalMap: grain, normalScale: new THREE.Vector2(0.14, 0.14) }));
  add(g, paper, 'day and date');
  own.push(grain, card, face, paper);
  group.traverse(o => { if (o.isMesh && !o.geometry.attributes.position.array.every(Number.isFinite)) report.warnings.push(`dial: ${o.name} has broken points`); });
  // the report says what the windows show, for the checks
  const tick = (date) => { show(date); report.date = `${DAYS[date.getDay()]} ${date.getDate()}`; };
  return { group, tick, dispose() { for (const t of own) t.dispose(); } };
}
