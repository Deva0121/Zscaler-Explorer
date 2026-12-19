import type { Inset, ModuleDefinition } from '../../types/explorer'
import { e, n, s } from '../dsl'

const map = (title: string, groups: [string, string[]][]): Inset => ({ t: 'mods', title, groups })

const mod: ModuleDefinition = {
  id: 'M14', short: 'CERTIFICATION PATH', title: 'Certification Path', cat: 'CAREER', planes: [1, 2, 3, 4, 5, 6, 7],
  overview: 'Three proctored exams cover the platform. ZDTA is the starting point for administrators, ZDTE goes deeper for engineers, and ZDXA covers digital experience. Older names still appear in job adverts.',
  spec: [
    ['KEY COMPONENTS', 'ZDTA, ZDTE, ZDXA'],
    ['TRAFFIC PATH', 'EDU-200 → ZDTA → EDU-202 → ZDTE. EDU-310 → ZDXA'],
    ['ADMIN LOCATION', 'Zscaler Academy, exams through Pearson VUE'],
    ['KEY PROOF / LOG', 'Digital badge after a proctored exam'],
    ['CERT EXAM', 'ZDTA, ZDTE, ZDXA'],
  ],
  topics: ['ZDTA: Digital Transformation Administrator (EDU-200)', 'ZDTE: Digital Transformation Engineer (EDU-202), not a rename of ZDTA', 'ZDXA: Digital Experience Administrator (EDU-310)', 'Legacy names: ZCCA-IA, ZCCA-PA, ZIA Admin, ZPA Admin', 'Exam blueprint and study path', 'Interview Q&A has its own section'],
  nodes: [
    n('you', 'laptop', 'You', 'M1 to M21', 0, 2), n('zdta', 'cert', 'ZDTA', 'EDU-200', 1, 1), n('zdte', 'cert', 'ZDTE', 'EDU-202', 2, 2), n('zdxa', 'cert', 'ZDXA', 'EDU-310', 1, 3),
    n('old', 'window', 'Legacy Names', 'ZCCA-IA, ZCCA-PA', 2, 0), n('hub', 'object', 'Interview Hub', 'Q1 to Q10', 4, 2),
  ],
  steps: [
    s('START: ZDTA', 'The administrator exam covers ZIA, ZPA and ZDX basics.', 'Zscaler lists the EDU-200 course and lab, the exam blueprint and a study guide as preparation. The 2026 candidate handbook gives 60 multiple-choice questions.', [1, 2, 3, 4, 5],
      [['COURSE', 'EDU-200, Zscaler for Users: Administrator'], ['QUESTIONS', '60, multiple choice'], ['STUDY HERE', 'M1 to M12']], [e('you', 'zdta', 'STUDY', 'EDU-200 course and hands-on lab', 'ctl', { call: 'EDU-200' })], { inset: map('MODULES FOR ZDTA', [['Core', ['M1', 'M2', 'M3', 'M4', 'M9']], ['Policy', ['M5', 'M6', 'M7', 'M8', 'M10', 'M11']], ['Operations', ['M12', 'M18']]]) }),
    s('NEXT: ZDTE', 'A different, deeper exam. It is not a rename of ZDTA.', 'ZDTE is the engineer level. EDU-202 goes into architecture, design, implementation and troubleshooting. Passing one does not grant the other.', [2, 3, 4, 5, 7],
      [['COURSE', 'EDU-202, Zscaler for Users: Engineer'], ['QUESTIONS', '60, multiple choice'], ['TRAP TO AVOID', 'Writing "ZDTE (formerly ZDTA)" on a CV']], [e('zdta', 'zdte', 'STUDY', 'EDU-202 course and hands-on lab', 'ctl', { call: 'EDU-202' })], { inset: map('MODULES FOR ZDTE', [['Design', ['M13', 'M15', 'M16', 'M17']], ['Policy depth', ['M5', 'M6', 'M7', 'M8', 'M10', 'M11']], ['Troubleshooting', ['M12', 'M18', 'M19', 'M20']]]) }),
    s('SPECIALIST: ZDXA', 'For people who own the experience ticket queue.', 'ZDXA is about digital experience: probes, scores, hop analysis and alerting. EDU-310 is the listed course.', [6],
      [['COURSE', 'EDU-310'], ['FITS', 'Service desk lead, NOC'], ['STUDY HERE', 'M12, M19, M20']], [e('you', 'zdxa', 'STUDY', 'EDU-310 course', 'tel', { call: 'EDU-310' })], { inset: map('MODULES FOR ZDXA', [['ZDX', ['M1', 'M12', 'M19', 'M20']]]) }),
    s('OLD NAMES PEOPLE STILL SEARCH', 'Translate them, then use the current ones.', 'ZCCA-IA, ZCCA-PA, ZIA Admin and ZPA Admin are earlier names. A job advert that asks for them usually means ZDTA-level knowledge today.', [3],
      [['OLD', 'ZCCA-IA, ZCCA-PA'], ['ALSO', 'ZIA Admin, ZPA Admin'], ['SAY', 'The current exam name']], [e('old', 'zdta', 'STUDY', 'Read as: ZDTA-level knowledge', 'bad', { call: 'old name' })]),
    s('STUDY PATH AND INTERVIEWS', 'Blueprint first, then labs, then talk out loud.', 'Print the exam blueprint and mark what you cannot explain in one sentence. The Interview Q&A is a full section of its own: use the hub to practise.', [1, 2, 3, 4, 5, 6, 7],
      [['1', 'Read the current blueprint'], ['2', 'Lab each gap'], ['3', 'Answer Q1 to Q10 aloud']], [e('zdte', 'hub', 'STUDY', 'Practise ten questions', 'app', { call: 'Q1 to Q10' })], { cta: 'hub', inset: map('INTERVIEW PREPARATION', [['Scenarios', ['M15', 'M16', 'M17', 'M18', 'M19', 'M20']], ['Method', ['M21']]]) }),
  ],
}
export default mod
