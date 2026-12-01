import React from 'react';
import type {ToothState, ToothSurface} from '../types/dental';

interface ToothAnatomy {
  roots: string[];
  canalLines: string[];
  implantX: [number, number];
  vestibularCrown: string;
  vestibularLines: string[];
  occlusalCrown: string;
  occlusalLines: string[];
  occlusalCenter: string;
  occlusalMesial: string;
  occlusalDistal: string;
  lingualCrown: string;
  lingualLines: string[];
  isLower: boolean;
}

function getUpperAnatomy(pos: number): ToothAnatomy {
  switch (pos) {
    case 8: // 18 / 28 - Upper 3rd Molar
      return {
        isLower: false,
        roots: [
          'M22,60 C19,44 13,26 15,20 C17,17 21,21 24,38 L27,60 Z',
          'M27,59 C27,41 25,22 27,18 C29,15 33,19 34,38 L35,59 Z',
          'M35,60 C38,44 43,28 41,22 C39,19 35,24 33,40 L31,60 Z',
        ],
        canalLines: [
          'M22,57 C20,44 17,30 16,22',
          'M30,57 C30,42 29,26 28,19',
          'M36,57 C38,44 40,30 40,24',
        ],
        implantX: [22, 38],
        vestibularCrown:
          'M14,61 C12,69 12,84 17,89 C22,93 27,92 30,90 C33,92 38,93 43,89 C48,84 48,69 46,61 C40,58 20,58 14,61 Z',
        vestibularLines: ['M30,66 L30,87', 'M16,64 C24,62 36,62 44,64'],
        occlusalCrown:
          'M16,104 C21,99 39,99 44,104 C48,110 47,126 42,131 C36,135 24,135 18,131 C13,126 12,110 16,104 Z',
        occlusalLines: [
          'M17,117 Q30,115 43,117',
          'M30,104 Q29,117 31,130',
          'M22,111 L26,116',
          'M38,111 L34,116',
        ],
        occlusalCenter: 'M22,109 Q30,107 38,109 L38,125 Q30,127 22,125 Z',
        occlusalMesial: 'M38,107 L44,107 L44,127 L38,127 Z',
        occlusalDistal: 'M15,107 L22,107 L22,127 L15,127 Z',
        lingualCrown:
          'M15,146 C18,142 42,142 45,146 C47,155 47,172 42,178 C36,182 32,180 30,178 C28,180 24,182 18,178 C13,172 13,155 15,146 Z',
        lingualLines: ['M30,146 L30,174', 'M17,149 C24,151 36,151 43,149'],
      };

    case 7: // 17 / 27 - Upper 2nd Molar
      return {
        isLower: false,
        roots: [
          'M19,60 C15,43 10,21 13,14 C16,11 20,17 23,37 L26,60 Z',
          'M26,59 C26,39 27,15 30,11 C33,11 35,19 35,38 L35,59 Z',
          'M36,60 C40,43 46,22 44,15 C41,12 37,18 34,38 L32,60 Z',
        ],
        canalLines: [
          'M21,57 C18,43 15,25 14,16',
          'M30,57 C30,40 30,22 30,13',
          'M38,57 C40,42 42,25 43,17',
        ],
        implantX: [21, 39],
        vestibularCrown:
          'M11,61 C9,70 10,85 16,90 C21,94 27,92 30,90 C33,92 39,94 44,90 C50,85 51,70 49,61 C42,58 18,58 11,61 Z',
        vestibularLines: ['M30,65 L30,88', 'M14,64 C23,62 37,62 46,64'],
        occlusalCrown:
          'M14,102 C20,97 40,97 46,102 C50,108 50,127 45,132 C38,136 22,136 15,132 C10,127 10,108 14,102 Z',
        occlusalLines: [
          'M15,117 Q30,115 45,117',
          'M30,102 Q29,117 31,132',
          'M20,108 L26,115',
          'M40,108 L34,115',
          'M21,126 L27,120',
        ],
        occlusalCenter: 'M21,108 Q30,106 39,108 L39,126 Q30,128 21,126 Z',
        occlusalMesial: 'M39,105 L47,105 L47,129 L39,129 Z',
        occlusalDistal: 'M13,105 L21,105 L21,129 L13,129 Z',
        lingualCrown:
          'M13,146 C17,142 43,142 47,146 C49,156 49,174 43,180 C37,183 32,181 30,179 C28,181 23,183 17,180 C11,174 11,156 13,146 Z',
        lingualLines: ['M30,146 L30,175', 'M16,149 C24,151 36,151 44,149'],
      };

    case 6: // 16 / 26 - Upper 1st Molar
      return {
        isLower: false,
        roots: [
          'M17,60 C13,41 8,19 11,12 C14,9 19,16 22,36 L25,60 Z',
          'M25,59 C25,37 27,13 30,9 C34,9 36,18 36,37 L35,59 Z',
          'M37,60 C42,41 48,20 46,13 C43,10 38,17 34,37 L32,60 Z',
        ],
        canalLines: [
          'M19,57 C16,42 13,24 12,14',
          'M30,57 C30,39 30,20 30,11',
          'M39,57 C42,41 44,24 45,15',
        ],
        implantX: [20, 40],
        vestibularCrown:
          'M9,61 C7,71 8,86 15,91 C21,95 27,93 30,90 C33,93 39,95 45,91 C52,86 53,71 51,61 C43,57 17,57 9,61 Z',
        vestibularLines: ['M30,65 L30,89', 'M12,64 C22,61 38,61 48,64'],
        occlusalCrown:
          'M12,101 C19,96 41,96 48,101 C52,107 52,128 47,133 C40,137 20,137 13,133 C8,128 8,107 12,101 Z',
        occlusalLines: [
          'M13,116 Q29,113 47,118',
          'M31,100 Q29,117 28,133',
          'M18,107 L27,114',
          'M42,107 L33,115',
          'M19,127 L27,120',
          'M41,126 L34,120',
        ],
        occlusalCenter: 'M20,107 Q30,105 40,107 L40,127 Q30,129 20,127 Z',
        occlusalMesial: 'M40,104 L49,104 L49,130 L40,130 Z',
        occlusalDistal: 'M11,104 L20,104 L20,130 L11,130 Z',
        lingualCrown:
          'M11,146 C15,141 45,141 49,146 C51,157 51,175 45,181 C39,185 33,182 30,179 C27,182 21,185 15,181 C9,175 9,157 11,146 Z',
        lingualLines: [
          'M30,145 L30,176',
          'M14,149 C24,151 36,151 46,149',
          'M38,166 C41,164 44,165 46,169',
        ],
      };

    case 5: // 15 / 25 - Upper 2nd Premolar
      return {
        isLower: false,
        roots: ['M21,60 C21,41 23,16 27,10 C30,8 33,14 35,34 L38,60 Z'],
        canalLines: ['M29,57 C29,40 28,22 28,12'],
        implantX: [23, 37],
        vestibularCrown:
          'M16,61 C14,70 15,82 21,88 C25,92 28,93 30,93 C32,93 35,92 39,88 C45,82 46,70 44,61 C38,58 22,58 16,61 Z',
        vestibularLines: ['M19,64 C25,62 35,62 41,64', 'M30,72 L30,90'],
        occlusalCrown:
          'M17,106 C22,100 38,100 43,106 C47,112 47,122 43,128 C38,134 22,134 17,128 C13,122 13,112 17,106 Z',
        occlusalLines: [
          'M20,117 L40,117',
          'M20,117 L17,113',
          'M20,117 L17,121',
          'M40,117 L43,113',
          'M40,117 L43,121',
        ],
        occlusalCenter: 'M22,110 Q30,108 38,110 L38,124 Q30,126 22,124 Z',
        occlusalMesial: 'M38,107 L45,107 L45,127 L38,127 Z',
        occlusalDistal: 'M15,107 L22,107 L22,127 L15,127 Z',
        lingualCrown:
          'M17,146 C22,143 38,143 43,146 C45,155 45,172 39,179 C35,183 32,184 30,184 C28,184 25,183 21,179 C15,172 15,155 17,146 Z',
        lingualLines: ['M21,151 C26,154 34,154 39,151', 'M22,167 Q30,173 38,167'],
      };

    case 4: // 14 / 24 - Upper 1st Premolar
      return {
        isLower: false,
        roots: [
          'M21,60 C21,39 23,13 27,7 C30,5 33,11 35,33 L39,60 Z',
          'M33,44 C35,30 37,16 34,11 C33,10 31,14 31,24',
        ],
        canalLines: ['M29,57 C29,39 28,20 28,9'],
        implantX: [23, 37],
        vestibularCrown:
          'M15,61 C13,71 15,83 20,89 C24,93 28,94 30,94 C32,94 36,93 40,89 C45,83 47,71 45,61 C39,58 21,58 15,61 Z',
        vestibularLines: ['M18,64 C25,62 35,62 42,64', 'M30,70 L30,91'],
        occlusalCrown:
          'M16,105 C21,99 39,99 44,105 C48,111 48,123 44,129 C39,135 21,135 16,129 C12,123 12,111 16,105 Z',
        occlusalLines: [
          'M19,117 L41,117',
          'M19,117 L16,112',
          'M19,117 L16,122',
          'M41,117 L44,112',
          'M41,117 L44,122',
        ],
        occlusalCenter: 'M22,109 Q30,107 38,109 L38,125 Q30,127 22,125 Z',
        occlusalMesial: 'M38,106 L46,106 L46,128 L38,128 Z',
        occlusalDistal: 'M14,106 L22,106 L22,128 L14,128 Z',
        lingualCrown:
          'M16,146 C21,143 39,143 44,146 C46,156 46,173 40,180 C36,184 32,185 30,185 C28,185 24,184 20,180 C14,173 14,156 16,146 Z',
        lingualLines: ['M20,151 C26,154 34,154 40,151', 'M21,168 Q30,175 39,168'],
      };

    case 3: // 13 / 23 - Upper Canine
      return {
        isLower: false,
        roots: ['M19,60 C20,37 24,10 28,4 C30,2 33,8 35,31 L40,60 Z'],
        canalLines: ['M29,57 C29,37 29,16 29,6'],
        implantX: [23, 37],
        vestibularCrown:
          'M15,61 C13,71 15,82 21,88 C25,92 28,95 30,95 C32,95 35,92 39,88 C45,82 47,71 45,61 C39,58 21,58 15,61 Z',
        vestibularLines: ['M18,64 C24,62 36,62 42,64', 'M30,68 L30,92'],
        occlusalCrown:
          'M16,113 C20,104 40,104 44,113 C45,119 37,130 30,132 C23,130 15,119 16,113 Z',
        occlusalLines: [
          'M20,115 Q30,112 40,115',
          'M30,113 L30,127',
          'M23,121 Q30,126 37,121',
        ],
        occlusalCenter: 'M22,110 L38,110 L35,126 L25,126 Z',
        occlusalMesial: 'M37,108 L44,112 L38,126 L34,123 Z',
        occlusalDistal: 'M23,108 L16,112 L22,126 L26,123 Z',
        lingualCrown:
          'M16,146 C21,142 39,142 44,146 C46,156 44,173 38,181 C34,185 32,187 30,187 C28,187 26,185 22,181 C16,173 14,156 16,146 Z',
        lingualLines: [
          'M21,153 Q30,159 39,153',
          'M30,157 L30,181',
          'M21,173 Q30,164 39,173',
        ],
      };

    case 2: // 12 / 22 - Upper Lateral Incisor
      return {
        isLower: false,
        roots: ['M21,60 C21,40 23,15 26,9 C29,7 33,13 35,34 L38,60 Z'],
        canalLines: ['M29,57 C29,40 28,21 28,11'],
        implantX: [24, 36],
        vestibularCrown:
          'M18,61 C16,71 16,84 20,90 C24,93 36,93 40,90 C44,85 44,71 42,61 C36,58 24,58 18,61 Z',
        vestibularLines: ['M20,64 C26,62 34,62 40,64'],
        occlusalCrown:
          'M17,112 C21,105 39,105 43,112 C43,118 36,128 30,130 C24,128 17,118 17,112 Z',
        occlusalLines: ['M21,113 L39,113', 'M24,119 Q30,124 36,119'],
        occlusalCenter: 'M23,110 L37,110 L34,125 L26,125 Z',
        occlusalMesial: 'M36,109 L43,112 L37,125 L34,121 Z',
        occlusalDistal: 'M24,109 L17,112 L23,125 L26,121 Z',
        lingualCrown:
          'M18,146 C22,143 38,143 42,146 C44,157 44,175 40,182 C36,185 24,185 20,182 C16,175 16,157 18,146 Z',
        lingualLines: [
          'M22,152 Q30,159 38,152',
          'M22,152 L22,174',
          'M38,152 L38,174',
          'M23,178 L27,172 L30,178 L33,172 L37,178',
        ],
      };

    case 1: // 11 / 21 - Upper Central Incisor
    default:
      return {
        isLower: false,
        roots: ['M18,60 C19,38 23,12 28,6 C30,4 34,10 36,33 L42,60 Z'],
        canalLines: ['M30,57 C30,38 30,18 29,8'],
        implantX: [23, 37],
        vestibularCrown:
          'M14,61 C12,72 13,86 17,91 C22,94 39,94 44,91 C47,87 47,72 45,61 C38,58 21,58 14,61 Z',
        vestibularLines: ['M16,64 C24,62 36,62 43,64'],
        occlusalCrown:
          'M13,111 C18,104 42,104 47,111 C46,118 38,129 30,131 C22,129 14,118 13,111 Z',
        occlusalLines: ['M17,112 L43,112', 'M22,119 Q30,125 38,119'],
        occlusalCenter: 'M21,109 L39,109 L36,126 L24,126 Z',
        occlusalMesial: 'M38,108 L46,111 L40,126 L36,122 Z',
        occlusalDistal: 'M22,108 L14,111 L20,126 L24,122 Z',
        lingualCrown:
          'M14,146 C19,142 41,142 46,146 C48,158 48,177 43,183 C38,186 22,186 17,183 C12,177 12,158 14,146 Z',
        lingualLines: [
          'M19,153 Q30,161 41,153',
          'M19,153 L19,176',
          'M41,153 L41,176',
          'M20,180 L25,172 L30,180 L35,172 L40,180',
        ],
      };
  }
}

function getLowerAnatomy(pos: number): ToothAnatomy {
  switch (pos) {
    case 8: // 48 / 38 - Lower 3rd Molar
      return {
        isLower: true,
        lingualCrown:
          'M14,13 C19,9 41,9 46,13 C48,22 47,39 44,47 C38,50 22,50 16,47 C13,39 12,22 14,13 Z',
        lingualLines: ['M30,13 L30,44', 'M17,44 C25,42 35,42 43,44'],
        occlusalCrown:
          'M16,60 C22,56 38,56 44,60 C48,65 48,83 43,88 C37,92 23,92 17,88 C12,83 12,65 16,60 Z',
        occlusalLines: [
          'M16,74 Q30,73 44,74',
          'M30,60 Q29,74 31,88',
          'M22,67 L27,72',
          'M38,67 L33,72',
        ],
        occlusalCenter: 'M21,65 Q30,63 39,65 L39,83 Q30,85 21,83 Z',
        occlusalMesial: 'M39,63 L46,63 L46,85 L39,85 Z',
        occlusalDistal: 'M14,63 L21,63 L21,85 L14,85 Z',
        vestibularCrown:
          'M13,101 C18,97 26,97 30,99 C34,97 42,97 47,101 C49,110 49,124 45,133 C39,136 21,136 15,133 C11,124 11,110 13,101 Z',
        vestibularLines: ['M30,101 L30,127', 'M17,129 C24,127 36,127 43,129'],
        roots: [
          'M16,132 L26,132 L24,149 C22,164 17,174 14,176 C12,177 11,170 13,156 Z',
          'M34,132 L44,132 L41,156 C38,170 34,176 32,175 C29,174 30,162 32,148 Z',
        ],
        canalLines: [
          'M21,135 C20,151 17,164 14,173',
          'M38,135 C37,151 35,163 33,172',
        ],
        implantX: [22, 38],
      };

    case 7: // 47 / 37 - Lower 2nd Molar
      return {
        isLower: true,
        lingualCrown:
          'M12,12 C18,8 42,8 48,12 C50,22 49,40 46,47 C39,50 21,50 14,47 C11,40 10,22 12,12 Z',
        lingualLines: ['M30,12 L30,44', 'M15,44 C24,42 36,42 45,44'],
        occlusalCrown:
          'M13,59 C20,55 40,55 47,59 C51,64 51,84 46,89 C39,93 21,93 14,89 C9,84 9,64 13,59 Z',
        occlusalLines: [
          'M13,74 L47,74',
          'M30,58 L30,90',
          'M20,66 L26,72',
          'M40,66 L34,72',
        ],
        occlusalCenter: 'M20,64 Q30,62 40,64 L40,84 Q30,86 20,84 Z',
        occlusalMesial: 'M40,62 L48,62 L48,86 L40,86 Z',
        occlusalDistal: 'M12,62 L20,62 L20,86 L12,86 Z',
        vestibularCrown:
          'M10,100 C16,96 25,96 30,99 C35,96 44,96 50,100 C52,110 51,125 47,133 C40,136 20,136 13,133 C9,125 8,110 10,100 Z',
        vestibularLines: ['M30,101 L30,128', 'M15,129 C24,127 36,127 45,129'],
        roots: [
          'M14,132 L26,132 L24,151 C21,169 16,180 13,182 C10,182 10,173 12,157 Z',
          'M34,132 L46,132 L43,157 C41,173 37,181 34,180 C31,179 31,167 33,150 Z',
        ],
        canalLines: [
          'M20,135 C19,153 16,169 13,179',
          'M40,135 C39,153 37,168 35,178',
        ],
        implantX: [21, 39],
      };

    case 6: // 46 / 36 - Lower 1st Molar
      return {
        isLower: true,
        lingualCrown:
          'M10,12 C16,7 44,7 50,12 C52,23 51,41 47,47 C40,51 20,51 13,47 C9,41 8,23 10,12 Z',
        lingualLines: ['M30,11 L30,45', 'M14,44 C23,42 37,42 46,44'],
        occlusalCrown:
          'M11,58 C18,54 42,54 49,58 C53,64 53,85 48,90 C41,94 19,94 12,90 C7,85 7,64 11,58 Z',
        occlusalLines: [
          'M11,74 Q30,72 49,75',
          'M27,57 L29,73 L24,90',
          'M35,73 L41,89',
          'M17,64 L25,72',
          'M43,64 L34,73',
        ],
        occlusalCenter: 'M19,63 Q30,61 41,63 L41,85 Q30,87 19,85 Z',
        occlusalMesial: 'M41,61 L50,61 L50,87 L41,87 Z',
        occlusalDistal: 'M10,61 L19,61 L19,87 L10,87 Z',
        vestibularCrown:
          'M8,100 C14,96 22,96 26,99 C30,96 36,96 40,99 C44,96 49,97 52,101 C54,112 52,126 48,133 C41,136 19,136 12,133 C8,126 6,112 8,100 Z',
        vestibularLines: [
          'M26,101 L26,127',
          'M40,101 L40,124',
          'M14,129 C23,127 37,127 46,129',
        ],
        roots: [
          'M13,132 L26,132 L23,154 C20,173 15,184 12,185 C9,185 9,175 11,158 Z',
          'M34,132 L47,132 L44,159 C42,175 38,184 35,183 C32,182 32,169 33,151 Z',
        ],
        canalLines: [
          'M19,135 C18,155 15,172 12,182',
          'M41,135 C40,155 38,171 36,180',
        ],
        implantX: [20, 40],
      };

    case 5: // 45 / 35 - Lower 2nd Premolar
      return {
        isLower: true,
        lingualCrown:
          'M16,13 C22,9 38,9 44,13 C46,23 45,40 42,47 C36,50 24,50 18,47 C15,40 14,23 16,13 Z',
        lingualLines: ['M21,21 Q30,27 39,21', 'M19,44 C26,42 34,42 41,44'],
        occlusalCrown:
          'M17,61 C22,56 38,56 43,61 C47,66 47,82 43,87 C38,92 22,92 17,87 C13,82 13,66 17,61 Z',
        occlusalLines: [
          'M20,74 L40,74',
          'M30,74 L30,86',
          'M20,74 L17,69',
          'M40,74 L43,69',
        ],
        occlusalCenter: 'M22,66 Q30,64 38,66 L38,82 Q30,84 22,82 Z',
        occlusalMesial: 'M38,63 L45,63 L45,85 L38,85 Z',
        occlusalDistal: 'M15,63 L22,63 L22,85 L15,85 Z',
        vestibularCrown:
          'M16,105 C21,98 27,96 30,96 C33,96 39,98 44,105 C46,115 45,126 42,133 C36,136 24,136 18,133 C15,126 14,115 16,105 Z',
        vestibularLines: ['M30,99 L30,124', 'M20,129 C26,127 34,127 40,129'],
        roots: ['M21,133 L39,133 L36,158 C34,174 31,182 29,181 C26,180 23,167 22,152 Z'],
        canalLines: ['M30,136 C30,154 29,170 29,179'],
        implantX: [23, 37],
      };

    case 4: // 44 / 34 - Lower 1st Premolar
      return {
        isLower: true,
        lingualCrown:
          'M17,14 C22,10 38,10 43,14 C45,23 44,40 41,47 C36,50 24,50 19,47 C16,40 15,23 17,14 Z',
        lingualLines: ['M22,23 Q30,29 38,23', 'M20,44 C26,42 34,42 40,44'],
        occlusalCrown:
          'M17,62 C22,57 38,57 43,62 C46,67 46,81 43,86 C38,91 22,91 17,86 C14,81 14,67 17,62 Z',
        occlusalLines: ['M20,75 L40,75', 'M30,66 L30,83'],
        occlusalCenter: 'M22,66 Q30,64 38,66 L38,82 Q30,84 22,82 Z',
        occlusalMesial: 'M38,64 L44,64 L44,84 L38,84 Z',
        occlusalDistal: 'M16,64 L22,64 L22,84 L16,84 Z',
        vestibularCrown:
          'M16,105 C21,98 27,96 30,96 C33,96 39,98 44,105 C46,115 44,126 41,133 C36,136 24,136 19,133 C16,126 14,115 16,105 Z',
        vestibularLines: ['M30,99 L30,124', 'M20,129 C26,127 34,127 40,129'],
        roots: ['M22,133 L38,133 L35,158 C33,174 30,181 28,180 C25,179 23,166 22,151 Z'],
        canalLines: ['M30,136 C30,154 29,169 28,178'],
        implantX: [24, 36],
      };

    case 3: // 43 / 33 - Lower Canine
      return {
        isLower: true,
        lingualCrown:
          'M18,14 C23,8 28,6 30,6 C32,6 37,8 42,14 C44,24 43,40 40,47 C35,50 25,50 20,47 C17,40 16,24 18,14 Z',
        lingualLines: [
          'M30,10 L30,34',
          'M22,38 Q30,32 38,38',
        ],
        occlusalCrown:
          'M17,73 C18,64 24,58 30,58 C36,58 42,64 43,73 C42,82 36,88 30,88 C24,88 18,82 17,73 Z',
        occlusalLines: ['M21,73 L39,73', 'M30,64 L30,81'],
        occlusalCenter: 'M23,64 L37,64 L37,82 L23,82 Z',
        occlusalMesial: 'M37,64 L42,68 L42,78 L37,82 Z',
        occlusalDistal: 'M23,64 L18,68 L18,78 L23,82 Z',
        vestibularCrown:
          'M17,104 C22,98 27,95 30,95 C33,95 38,98 43,104 C45,114 43,126 40,133 C35,136 25,136 20,133 C17,126 15,114 17,104 Z',
        vestibularLines: ['M30,98 L30,124', 'M21,129 C26,127 34,127 39,129'],
        roots: ['M21,133 L39,133 L36,161 C34,180 30,189 28,188 C25,187 23,172 22,155 Z'],
        canalLines: ['M30,136 C30,157 29,176 28,186'],
        implantX: [24, 36],
      };

    case 2: // 42 / 32 - Lower Lateral Incisor
      return {
        isLower: true,
        lingualCrown:
          'M19,11 C23,9 37,9 41,11 C42,21 41,39 38,47 C34,50 26,50 22,47 C19,39 18,21 19,11 Z',
        lingualLines: [
          'M23,14 L23,37',
          'M37,14 L37,37',
          'M24,38 Q30,32 36,38',
        ],
        occlusalCrown:
          'M19,73 C20,66 25,62 30,62 C35,62 40,66 41,73 C40,80 35,85 30,85 C25,85 20,80 19,73 Z',
        occlusalLines: ['M22,74 L38,74'],
        occlusalCenter: 'M24,66 L36,66 L36,81 L24,81 Z',
        occlusalMesial: 'M36,66 L40,70 L40,77 L36,81 Z',
        occlusalDistal: 'M24,66 L20,70 L20,77 L24,81 Z',
        vestibularCrown:
          'M18,100 C22,97 38,97 42,100 C43,110 41,125 38,133 C34,136 26,136 22,133 C19,125 17,110 18,100 Z',
        vestibularLines: ['M23,129 C27,127 33,127 37,129'],
        roots: ['M23,133 L37,133 L34,159 C33,174 30,182 28,181 C26,180 24,167 24,152 Z'],
        canalLines: ['M30,136 C30,154 29,170 28,179'],
        implantX: [25, 35],
      };

    case 1: // 41 / 31 - Lower Central Incisor
    default:
      return {
        isLower: true,
        lingualCrown:
          'M20,11 C24,9 36,9 40,11 C41,21 40,39 37,47 C34,50 26,50 23,47 C20,39 19,21 20,11 Z',
        lingualLines: [
          'M24,14 L24,37',
          'M36,14 L36,37',
          'M25,38 Q30,33 35,38',
        ],
        occlusalCrown:
          'M20,73 C21,66 25,63 30,63 C35,63 39,66 40,73 C39,80 35,84 30,84 C25,84 21,80 20,73 Z',
        occlusalLines: ['M23,74 L37,74'],
        occlusalCenter: 'M25,67 L35,67 L35,80 L25,80 Z',
        occlusalMesial: 'M35,67 L39,70 L39,77 L35,80 Z',
        occlusalDistal: 'M25,67 L21,70 L21,77 L25,80 Z',
        vestibularCrown:
          'M19,100 C23,97 37,97 41,100 C42,110 40,125 37,133 C34,136 26,136 23,133 C20,125 18,110 19,100 Z',
        vestibularLines: ['M24,129 C27,127 33,127 36,129'],
        roots: ['M24,133 L36,133 L34,158 C32,172 30,179 29,179 C27,178 25,167 25,152 Z'],
        canalLines: ['M30,136 C30,153 29,168 29,177'],
        implantX: [25.5, 34.5],
      };
  }
}

function getStateOverlayFill(st?: ToothState): string | null {
  switch (st) {
    case 'caries':
      return 'rgba(229, 72, 77, 0.56)';
    case 'obt':
      return 'rgba(59, 130, 246, 0.55)';
    case 'corona':
      return 'rgba(245, 158, 11, 0.52)';
    default:
      return null;
  }
}

interface Props {
  toothNum: number;
  state: ToothState;
  surfaces?: Partial<Record<ToothSurface, ToothState>>;
  isSelected?: boolean;
  onSelectTooth: () => void;
  onSelectSurface?: (surface: 'V' | 'O' | 'L') => void;
}

export const AnatomicalToothSvg: React.FC<Props> = ({
  toothNum,
  state,
  surfaces,
  isSelected,
  onSelectTooth,
  onSelectSurface,
}) => {
  const pos = toothNum % 10;
  const isUpper = toothNum < 30;
  const isMirrored =
    (toothNum >= 21 && toothNum <= 28) || (toothNum >= 31 && toothNum <= 38);

  const anatomy = isUpper ? getUpperAnatomy(pos) : getLowerAnatomy(pos);
  const isMissing = state === 'aus';
  const isExtraction = state === 'ext';
  const isImplant = state === 'impl';
  const isEndo = state === 'endo';

  const effectiveV = surfaces?.V || (state !== 'sano' ? state : undefined);
  const effectiveO = surfaces?.O || (state !== 'sano' ? state : undefined);
  const effectiveL = surfaces?.L || (state !== 'sano' ? state : undefined);
  const effectiveM = surfaces?.M;
  const effectiveD = surfaces?.D;

  const vFill = getStateOverlayFill(effectiveV);
  const oFill = getStateOverlayFill(effectiveO);
  const lFill = getStateOverlayFill(effectiveL);
  const mFill = getStateOverlayFill(effectiveM);
  const dFill = getStateOverlayFill(effectiveD);

  const crownFill =
    state === 'corona' ? 'url(#sm-corona-grad)' : 'url(#sm-enamel-grad)';

  const handleZoneClick = (e: React.MouseEvent, zone: 'V' | 'O' | 'L') => {
    if (isSelected && onSelectSurface) {
      e.stopPropagation();
      onSelectSurface(zone);
    } else {
      onSelectTooth();
    }
  };

  const [impL, impR] = anatomy.implantX;
  const impTop = isUpper ? 16 : 134;
  const impBot = isUpper ? 59 : 178;
  const impThreads = [0.22, 0.4, 0.58, 0.76, 0.9];

  return (
    <svg
      viewBox="0 0 60 190"
      className={`w-full h-auto block select-none transition-opacity ${
        isMissing ? 'opacity-30' : 'opacity-100'
      }`}
      role="img"
      aria-label={`Pieza dental ${toothNum}`}
    >
      <g transform={isMirrored ? 'translate(60 0) scale(-1 1)' : undefined}>
        {/* ROOTS OR IMPLANT FIXTURE */}
        {isImplant ? (
          <g>
            <rect
              x={impL + 1}
              y={impTop}
              width={impR - impL - 2}
              height={impBot - impTop}
              rx={2.5}
              fill="url(#sm-implant-grad)"
              stroke="#334155"
              strokeWidth="1.2"
            />
            {impThreads.map((t) => {
              const ty = impTop + (impBot - impTop) * t;
              return (
                <line
                  key={t}
                  x1={impL}
                  y1={ty}
                  x2={impR}
                  y2={ty + 1.5}
                  stroke="#334155"
                  strokeWidth="1.2"
                />
              );
            })}
          </g>
        ) : (
          <g>
            {anatomy.roots.map((d, idx) => (
              <path
                key={idx}
                d={d}
                fill="url(#sm-root-grad)"
                stroke="#786843"
                strokeWidth="1.15"
                strokeLinejoin="round"
              />
            ))}
            {isEndo &&
              anatomy.canalLines.map((d, idx) => (
                <path
                  key={idx}
                  d={d}
                  fill="none"
                  stroke="#7c3aed"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              ))}
          </g>
        )}

        {/* VESTIBULAR CROWN */}
        <g
          onClick={(e) => handleZoneClick(e, 'V')}
          className="cursor-pointer"
        >
          <path
            d={anatomy.vestibularCrown}
            fill={crownFill}
            stroke={state === 'corona' ? '#b45309' : '#586056'}
            strokeWidth="1.25"
            strokeLinejoin="round"
          />
          {vFill && (
            <path d={anatomy.vestibularCrown} fill={vFill} pointerEvents="none" />
          )}
          {anatomy.vestibularLines.map((d, idx) => (
            <path
              key={idx}
              d={d}
              fill="none"
              stroke="#767f73"
              strokeWidth="0.95"
              strokeLinecap="round"
              pointerEvents="none"
            />
          ))}
        </g>

        {/* OCCLUSAL / INCISAL VIEW */}
        <g
          onClick={(e) => handleZoneClick(e, 'O')}
          className="cursor-pointer"
        >
          <path
            d={anatomy.occlusalCrown}
            fill={crownFill}
            stroke={state === 'corona' ? '#b45309' : '#586056'}
            strokeWidth="1.25"
            strokeLinejoin="round"
          />
          {oFill && (
            <path
              d={surfaces?.O ? anatomy.occlusalCenter : anatomy.occlusalCrown}
              fill={oFill}
              pointerEvents="none"
            />
          )}
          {mFill && (
            <path
              d={anatomy.occlusalMesial}
              fill={mFill}
              opacity={0.9}
              pointerEvents="none"
            />
          )}
          {dFill && (
            <path
              d={anatomy.occlusalDistal}
              fill={dFill}
              opacity={0.9}
              pointerEvents="none"
            />
          )}
          {anatomy.occlusalLines.map((d, idx) => (
            <path
              key={idx}
              d={d}
              fill="none"
              stroke="#687066"
              strokeWidth="1.05"
              strokeLinecap="round"
              strokeLinejoin="round"
              pointerEvents="none"
            />
          ))}
        </g>

        {/* PALATAL / LINGUAL CROWN */}
        <g
          onClick={(e) => handleZoneClick(e, 'L')}
          className="cursor-pointer"
        >
          <path
            d={anatomy.lingualCrown}
            fill={crownFill}
            stroke={state === 'corona' ? '#b45309' : '#586056'}
            strokeWidth="1.25"
            strokeLinejoin="round"
          />
          {lFill && (
            <path d={anatomy.lingualCrown} fill={lFill} pointerEvents="none" />
          )}
          {anatomy.lingualLines.map((d, idx) => (
            <path
              key={idx}
              d={d}
              fill="none"
              stroke="#767f73"
              strokeWidth="0.95"
              strokeLinecap="round"
              strokeLinejoin="round"
              pointerEvents="none"
            />
          ))}
        </g>
      </g>

      {/* CLINICAL OVERLAY SYMBOLS (EXTRACTION / MISSING) */}
      {isExtraction && (
        <g pointerEvents="none">
          <line
            x1="12"
            y1={isUpper ? 16 : 98}
            x2="48"
            y2={isUpper ? 92 : 178}
            stroke="#ea580c"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <line
            x1="48"
            y1={isUpper ? 16 : 98}
            x2="12"
            y2={isUpper ? 92 : 178}
            stroke="#ea580c"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        </g>
      )}
      {isMissing && (
        <g pointerEvents="none">
          <line
            x1="12"
            y1={isUpper ? 75 : 116}
            x2="48"
            y2={isUpper ? 75 : 116}
            stroke="#64748b"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        </g>
      )}
    </svg>
  );
};
