"""Guarded Arcana editorial refresh. Does not touch bundled application or other microsites."""
import re,sys,html
from pathlib import Path
root=Path(sys.argv[1]); p=root/'guide/major-arcana-meanings/index.html'
s=p.read_text()
assert 'arcana-action-20261226' not in s
actions=[
("새로운 시도를 15분짜리 초안으로 시작하고, 끝나면 계속할지 메모하세요.","준비 없이 위험한 결정을 내리라는 뜻은 아닙니다."),
("종이 위에 가진 도구·경험·도움을 줄 사람을 하나씩 적고, 연결할 방법 하나를 실행하세요.","자원이 많아 보여도 실제 사용 가능한지 먼저 확인하세요."),
("결론을 미룬 채 관찰한 사실 한 줄, 아직 모르는 점 한 줄을 분리해 적으세요.","침묵을 상대의 동의나 거절로 해석하지 마세요."),
("지금 돌봐야 할 일 하나를 고르고 10분 동안 방해 요소를 치워 주세요.","모든 사람의 필요를 혼자 책임질 필요는 없습니다."),
("오늘의 역할·마감·위임 범위를 한 줄씩 적어 팀원과 공유하세요.","통제와 협력을 구분하세요."),
("익숙한 방식의 장점과 한계를 각각 하나 적고, 바꿔볼 단계를 정하세요.","관행이 있다는 이유만으로 타당하다고 보지 마세요."),
("두 선택지를 적고 내가 양보할 수 없는 가치 하나를 각각 비교하세요.","상대의 마음이나 관계의 미래를 대신 정하지 마세요."),
("오늘 집중할 목표 하나를 정하고, 그 목표와 관계없는 일 한 가지를 잠시 미루세요.","속도보다 목표 방향을 확인하세요."),
("말하기 어려운 요청을 짧은 문장 하나로 정리한 뒤 차분하게 연습하세요.","억눌러 참는 것과 감정을 조절하는 것은 다릅니다."),
("10분 동안 알림을 닫고 지금 고민 중인 결정의 근거와 의문을 적으세요.","외부 정보가 필요한 문제에는 적절한 사람에게 확인하세요."),
("계획이 틀어질 경우 선택할 대안 두 가지와 전환 조건을 정하세요.","예측보다 대응 가능성을 키우세요."),
("결정에 필요한 사실, 기준, 상대에게 미칠 영향을 표로 나눠 적으세요.","법률 또는 재무 판단은 관련 사실과 자격 있는 전문가를 우선하세요."),
("내가 반대편에 있다면 어떤 정보를 더 원할지 적고 그 질문을 확인하세요.","관점을 바꾸는 일은 필요한 행동을 영원히 미루는 뜻이 아닙니다."),
("역할이 끝난 습관 하나와 그 자리를 채울 구체적인 행동을 정하세요.","실제 사망이나 사건을 예고한다고 해석하지 마세요."),
("현재 일정에서 과도하게 쓰는 시간 하나를 10분 줄여 회복 시간을 확보하세요.","모두에게 같은 균형이 맞는 것은 아닙니다."),
("반복하고 후회하는 상황의 시작 신호를 적고, 대신 할 행동 하나를 정하세요.","실제 중독이나 위험은 전문 지원을 받으세요."),
("지금 계획을 떠받치는 전제 세 개 가운데 확인되지 않은 것을 찾아 검증하세요.","불확실한 카드 해석만으로 계약을 취소하거나 자산을 처분하지 마세요."),
("실패 뒤에도 유지할 수 있는 작은 약속 하나를 내일 일정에 넣으세요.","희망이 결과를 보장하는 것은 아닙니다."),
("불안을 일으킨 일을 사실·추측·확인할 질문 세 칸으로 나눠 적으세요.","추측을 증거처럼 받아들이지 마세요."),
("최근 잘된 일 하나를 도움 준 사람과 구체적 결과까지 적어 감사 인사를 준비하세요.","다른 사람의 결과와 성급히 비교하지 마세요."),
("지난 선택에서 얻은 교훈 하나와 다음번에 바꿀 기준 하나를 기록하세요.","과거 판단을 반복해서 자책하기보다 확인된 교훈을 사용하세요."),
("완료한 일의 결과물·남은 일·다음 단계 세 가지를 정리해 마무리하세요.","완벽해질 때까지 끝내지 못하는 상태를 경계하세요.")]
pattern=r'(<article><b>(\d+) [\s\S]*?</b><small>[\s\S]*?</small><p>[\s\S]*?</p>)(</article>)'
seen=[]
def change(m):
 i=int(m.group(2)); assert i==len(seen); seen.append(i); a,c=actions[i]
 return m.group(1)+f'<p class="arcana-action-20261226"><strong>오늘의 작은 실천</strong> {html.escape(a)}</p><p class="arcana-caution"><strong>해석할 때</strong> {html.escape(c)}</p>'+m.group(3)
s=re.sub(pattern,change,s);assert seen==list(range(22)),seen
s=s.replace('2026년 9월 12일','2026년 12월 26일').replace('"dateModified":"2026-09-12"','"dateModified":"2026-12-26"')
p.write_text(s)
css=root/'content.css';c=css.read_text();assert '.arcana-action-20261226' not in c;c+='\n/* Arcana card-specific actionable prompts */\n.arcana-action-20261226{border-top:1px solid #d2c6c0;padding-top:10px;color:#352b2c!important}.arcana-action-20261226 strong,.arcana-caution strong{display:block;font-size:0.82rem;color:#74513b;margin-bottom:4px}.arcana-caution{font-size:.9rem!important;line-height:1.65;color:#55464c!important}.cards article{min-width:0;word-break:keep-all;overflow-wrap:anywhere}.cards article p{line-height:1.7}.hero h1,.article h2{word-break:keep-all;overflow-wrap:anywhere;text-wrap:balance}\n'
css.write_text(c)
sm=root/'sitemap.xml';s=sm.read_text();a='<loc>https://arcana-day.pages.dev/guide/major-arcana-meanings/</loc><lastmod>2026-09-12</lastmod>';assert s.count(a)==1;sm.write_text(s.replace(a,a.replace('2026-09-12','2026-12-26')))
print('22 distinct practical actions and cautions updated; existing routes preserved.')
