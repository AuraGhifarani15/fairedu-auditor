import json
import requests
import uuid
import numpy as np
import pandas as pd
import plotly.express as px
import streamlit as st

st.set_page_config(page_title='FairEdu Auditor', page_icon='⚖️', layout='wide')
st.markdown('''<style>[data-testid="stMetric"]{background:#F0FDFA;border:1px solid #CCFBF1;padding:16px;border-radius:12px;color:#134E4A} .block-container{padding-top:2rem}</style>''', unsafe_allow_html=True)

API = 'http://127.0.0.1:8000'

def api(method, path, **kwargs):
    try:
        response = requests.request(method, API + path, timeout=60, **kwargs)
        response.raise_for_status()
        return response.json()
    except requests.HTTPError as e:
        try: detail = e.response.json().get('detail', str(e))
        except ValueError: detail = str(e)
        st.error(f'Permintaan gagal: {detail}')
    except (requests.RequestException, ValueError) as e:
        st.error(f'Backend tidak dapat diakses: {e}')
    return None

audit = api('GET', '/api/v1/audit/summary')
if audit is None:
    st.info('Pastikan server FastAPI berjalan pada port 8000.')
    st.stop()
features = audit['features']
selected = audit['selected_model']
models = audit['models']
result = models[selected]
gate = result['ethics_gate']
validation = audit['validation'][selected]['ethics_gate']

allowed = (audit['ethics_status']=='PASS' and audit['operating_mode']=='DECISION_SUPPORT' and validation['status']=='PASS' and gate['status']=='PASS' and result.get('deterministic') is True)
status = 'LULUS' if allowed else 'TIDAK LULUS'
mode = 'Pendukung keputusan' if allowed else 'Peninjauan manual saja'
labels = {'Admission grade':'Nilai masuk','Previous qualification (grade)':'Nilai pendidikan sebelumnya','Age at enrollment':'Usia saat masuk','Curricular units 1st sem (enrolled)':'Mata kuliah diambil semester 1','Curricular units 1st sem (approved)':'Mata kuliah lulus semester 1','Curricular units 1st sem (grade)':'Nilai semester 1','Tuition fees up to date':'Pembayaran kuliah lancar','Debtor':'Memiliki utang','Scholarship holder':'Penerima beasiswa','Daytime/evening attendance':'Perkuliahan siang/malam'}
metrics = {'Accuracy':'Akurasi','Precision':'Presisi','Recall':'Recall (sensitivitas)','F1 Score':'Skor F1','ROC AUC':'ROC AUC','Caseload':'Proporsi prediksi dropout','Demographic Parity Difference':'Selisih paritas demografis (DP)','Disparate Impact':'Rasio dampak berbeda (DI)','Equal Opportunity Difference':'Selisih kesempatan setara (TPR)','FPR Difference':'Selisih FPR','Equalized Odds Difference':'Selisih Equalized Odds','Selection Rate':'Tingkat prediksi positif','TPR':'TPR (sensitivitas)','FPR':'FPR (positif palsu)'}
model_names = {'Baseline':'Model dasar','Reweighing':'Reweighing','GridSearch':'GridSearch'}
colors = {'Model dasar':'#94A3B8','Reweighing':'#14B8A6','GridSearch':'#0F766E'}
classes = {0:'Lulus studi',1:'Putus studi (dropout)'}

def banner():
    if allowed: st.success('Gerbang etika: LULUS. Keputusan akhir tetap pada manusia.')
    else: st.warning('Gerbang etika: TIDAK LULUS — peninjauan manual saja. Rekomendasi otomatis dinonaktifkan. Prediksi hanya untuk demonstrasi.')

def table(data, category):
    return pd.DataFrame({model_names.get(n,n):v[category] for n,v in data.items()}).rename(index=metrics)

def chart(df, x, y, color=None, **kwargs):
    fig=px.bar(df,x=x,y=y,color=color,**kwargs)
    st.plotly_chart(fig,use_container_width=True)

def translate_explanation(df):
    df=df.copy()
    if 'Feature' in df: df['Feature']=df['Feature'].map(lambda x:labels.get(x,x))
    if 'SHAP Value' in df:
        df['Direction']=np.select([df['SHAP Value']>0,df['SHAP Value']<0],['Meningkatkan skor risiko','Menurunkan skor risiko'],default='Netral')
    return df.rename(columns={'Feature':'Fitur','Value':'Nilai','SHAP Value':'Nilai SHAP','Absolute SHAP':'Besaran SHAP','Importance':'Besaran SHAP','Direction':'Arah kontribusi'})

def show_explanation(df):
    st.dataframe(df,hide_index=True,use_container_width=True)
    if {'Fitur','Nilai SHAP'}.issubset(df.columns):
        chart(df,'Nilai SHAP','Fitur','Arah kontribusi',orientation='h',color_discrete_map={'Meningkatkan skor risiko':'#DC2626','Menurunkan skor risiko':'#0D9488','Netral':'#94A3B8'})
    st.caption('SHAP menjelaskan kontribusi terhadap output mentah model, bukan hubungan sebab-akibat.')

with st.sidebar:
    st.title('⚖️ FairEdu Auditor')
    st.caption('AI beretika untuk keadilan pendidikan')
    page=st.radio('Menu utama',['Beranda','Analisis Risiko Mahasiswa','Audit Keadilan','Simulasi Mitigasi Bias','Gerbang Etika','Riwayat Analisis','Peninjauan Keputusan Manusia','Riwayat Audit'])
    st.divider()
    st.write('Model terpilih:',model_names.get(selected,selected))
    st.write('Mode operasional:',mode)
    st.write('Status etika:',status)
    st.caption('Prototipe penelitian — ICT dan Islam')

if page=='Beranda':
    st.title('⚖️ FairEdu Auditor')
    st.write('Sistem audit dan mitigasi bias algoritma pada prediksi risiko putus studi mahasiswa berbasis prinsip etika Islam dan Maqashid Syariah.')
    banner()
    p=result['performance']; f=result['fairness']
    c=st.columns(4)
    for col,n,v in zip(c,['Jumlah data','Akurasi','Recall dropout','Gerbang etika'],[f"{audit['dataset_size']:,}",f"{p['Accuracy']:.2%}",f"{p['Recall']:.2%}",status]): col.metric(n,v)
    st.subheader('Perbandingan kinerja model — data pengujian')
    df=table(models,'performance'); st.dataframe(df.style.format('{:.4f}'),use_container_width=True)
    d=df.loc[[metrics[k] for k in ['Accuracy','Precision','Recall','F1 Score','ROC AUC']]].rename_axis('Metrik').reset_index().melt(id_vars='Metrik',var_name='Model',value_name='Skor')
    chart(d,'Metrik','Skor','Model',barmode='group',color_discrete_map=colors,text_auto='.3f')
    st.subheader('Ringkasan keadilan model terpilih')
    for col,k in zip(st.columns(3),['Equal Opportunity Difference','Demographic Parity Difference','Disparate Impact']): col.metric(metrics[k],f'{f[k]:.4f}')
    st.subheader('Metode penelitian')
    st.write('Model dasar: LightGBM tanpa mitigasi. Reweighing: pembobotan data pelatihan berdasarkan kelompok dan target. GridSearch: mitigasi saat pelatihan dengan batasan True Positive Rate Parity dari Fairlearn.')
    st.subheader('Informasi dataset')
    st.write('Dataset UCI Predict Students’ Dropout and Academic Success berasal dari Portugal. Model belum divalidasi untuk mahasiswa Indonesia.')
    split=audit['split']; d=pd.DataFrame({'Bagian':['Pelatihan','Validasi','Pengujian'],'Jumlah':[split['train'],split['validation'],split['test']]})
    st.plotly_chart(px.pie(d,names='Bagian',values='Jumlah',hole=.55),use_container_width=True)
    st.markdown('[Sumber dataset resmi](https://doi.org/10.24432/C5MC89)')

elif page=='Analisis Risiko Mahasiswa':
    st.title('🎓 Analisis Risiko Mahasiswa'); banner()
    st.info('Gunakan data sintetis atau anonim. Jangan memasukkan nama, NIM, atau identitas mahasiswa. Analisis menggunakan data hingga semester pertama.')
    with st.form('assessment'):
        code=st.text_input('Kode kasus anonim',max_chars=40,placeholder='Kosongkan untuk kode otomatis')
        a,b=st.columns(2)
        with a:
            admission=st.number_input('Nilai masuk (0–200)',0.,200.,130.)
            previous=st.number_input('Nilai pendidikan sebelumnya (0–200)',0.,200.,125.)
            age=st.number_input('Usia saat masuk',15,100,20)
            enrolled=st.number_input('Jumlah mata kuliah diambil semester 1',0,50,6)
            approved=st.number_input('Jumlah mata kuliah lulus semester 1',0,50,2)
            grade=st.number_input('Nilai semester 1 (0–20)',0.,20.,10.)
        with b:
            tuition=st.selectbox('Pembayaran kuliah lancar?',['Ya','Tidak'])
            debtor=st.selectbox('Memiliki utang?',['Tidak','Ya'])
            scholarship=st.selectbox('Penerima beasiswa?',['Tidak','Ya'])
            attendance=st.selectbox('Jadwal perkuliahan',['Siang','Malam'])
        submit=st.form_submit_button('Analisis risiko',type='primary')
    if submit:
        st.session_state.pop('assessment_result',None)
        if approved > enrolled:
            st.error('Jumlah mata kuliah lulus tidak boleh melebihi jumlah yang diambil.')
        else:
            payload = dict(case_code=code.strip() or 'DEMO-'+uuid.uuid4().hex[:12], admission_grade=admission, previous_grade=previous, age=age, enrolled=enrolled, approved=approved, semester_grade=grade, tuition_paid=int(tuition=='Ya'), debtor=int(debtor=='Ya'), scholarship=int(scholarship=='Ya'), attendance=int(attendance=='Siang'))
            r = api('POST','/api/v1/assess',json=payload)
            if r is not None:
                st.session_state['assessment_result'] = r
                st.success('Analisis tersimpan di database.')
    r=st.session_state.get('assessment_result')
    if r:
        st.subheader('Hasil analisis — '+r['case_code'])
        for col,n,v in zip(st.columns(3),['Skor model dasar','Skor setelah mitigasi','Selisih skor'],[f"{r['baseline_risk']:.2%}",f"{r['active_risk']:.2%}",f"{(r['active_risk']-r['baseline_risk'])*100:+.2f} poin %"]): col.metric(n,v)
        st.progress(r['active_risk']); st.caption('Skor model bukan probabilitas dropout yang telah dikalibrasi.')
        st.write('Label prediksi eksperimental:',classes[r['prediction']]); banner()
        st.subheader('Penjelasan prediksi AI — SHAP')
        try: show_explanation(translate_explanation(pd.DataFrame(r['explanation']).rename(columns={'feature':'Feature','shap_value':'SHAP Value'}).drop(columns=['direction'],errors='ignore')))
        except Exception as e: st.error(f'Penjelasan SHAP tidak tersedia: {e}')
        st.download_button('Unduh hasil analisis',json.dumps(r,indent=2),'assessment_result.json','application/json')

elif page=='Audit Keadilan':
    st.title('📊 Audit Keadilan Algoritma'); banner()
    split=st.radio('Data evaluasi',['Pengujian','Validasi'],horizontal=True)
    data=models if split=='Pengujian' else audit['validation']
    df=table(data,'fairness'); st.dataframe(df.style.format('{:.4f}'),use_container_width=True)
    key=st.selectbox('Pilih metrik keadilan',list(data[selected]['fairness']),format_func=lambda k:metrics.get(k,k))
    d=df.loc[metrics.get(key,key)].rename('Skor').rename_axis('Model').reset_index()
    fig=px.bar(d,x='Model',y='Skor',color='Model',text_auto='.4f',color_discrete_map=colors)
    thresholds={'Demographic Parity Difference':.10,'Disparate Impact':.80,'Equal Opportunity Difference':.08,'FPR Difference':.10}
    if key in thresholds: fig.add_hline(y=thresholds[key],line_dash='dash',annotation_text='Ambang proyek')
    st.plotly_chart(fig,use_container_width=True)
    descriptions={'Demographic Parity Difference':'Selisih tingkat prediksi positif antarkelompok. Semakin kecil semakin baik.','Disparate Impact':'Rasio tingkat prediksi positif terendah terhadap tertinggi. Mendekati 1 berarti lebih setara.','Equal Opportunity Difference':'Selisih sensitivitas (TPR) antarkelompok. Semakin kecil semakin baik.','FPR Difference':'Selisih tingkat positif palsu antarkelompok.','Equalized Odds Difference':'Nilai terbesar dari selisih TPR dan FPR.'}
    st.info(descriptions.get(key,''))
    st.subheader('Perubahan kesenjangan kesempatan setara')
    base=data['Baseline']['fairness']['Equal Opportunity Difference']
    rows=[]
    for n,v in data.items():
        gap=v['fairness']['Equal Opportunity Difference']; rows.append({'Model':model_names.get(n,n),'Selisih TPR':gap,'Pengurangan (%)':(base-gap)/base*100 if base else None})
    st.dataframe(pd.DataFrame(rows),hide_index=True,use_container_width=True)
    st.caption('Pemilihan model dilakukan pada data validasi, bukan data pengujian.')
    st.subheader('Kinerja berdasarkan gender — data pengujian')
    n=st.selectbox('Pilih model',list(models),format_func=lambda k:model_names.get(k,k))
    group=pd.DataFrame.from_dict(models[n]['group_metrics'],orient='index').rename(index={'Female':'Perempuan','Male':'Laki-laki'},columns=metrics)
    st.dataframe(group.style.format('{:.4f}'),use_container_width=True)
    d=group[[metrics[k] for k in ['Selection Rate','TPR','FPR']]].rename_axis('Gender').reset_index().melt(id_vars='Gender',var_name='Metrik',value_name='Skor')
    chart(d,'Metrik','Skor','Gender',barmode='group')
    st.subheader('Interval kepercayaan 95% — data pengujian')
    ci=models[n].get('confidence_interval',{})
    for col,k,label in zip(st.columns(2),['Recall CI 95%','TPR Gap CI 95%'],['Interval recall','Interval selisih TPR']):
        v=ci.get(k); col.write(f"{label}: {v if v is not None else 'Tidak tersedia'}")
    st.caption('Interval dihitung dengan bootstrap berstrata sebanyak 1.000 iterasi.')
    if st.button('Catat peninjauan audit'):
        if api('POST','/api/v1/audit/evaluate') is not None: st.success('Peninjauan audit tersimpan. Evaluasi tidak dihitung ulang.')
    st.download_button('Unduh laporan audit',json.dumps(audit,indent=2),'audit_metrics.json','application/json')

elif page=='Simulasi Mitigasi Bias':
    st.title('🔄 Simulasi Mitigasi Bias'); banner()
    samples = api('GET','/api/v1/audit/compare')
    if not samples: st.info('Tidak ada contoh dengan perubahan label prediksi pada data pengujian.')
    else:
        code=st.selectbox('Pilih kasus anonim',[s['case_code'] for s in samples]); s=next(s for s in samples if s['case_code']==code)
        for col,title,risk,pred in zip(st.columns(2),['Sebelum mitigasi','Setelah mitigasi'],['baseline_risk','active_risk'],['baseline_prediction','active_prediction']):
            col.subheader(title); col.metric('Skor risiko',f"{s[risk]:.2%}"); col.write(f"Prediksi: {classes[int(s[pred])]}"); col.progress(float(s[risk]))
        st.write('Hasil aktual:',classes[int(s['actual_label'])])
        st.subheader('Data masukan'); st.dataframe(pd.DataFrame([(labels.get(k,k),v) for k,v in s['features'].items()],columns=['Fitur','Nilai']),hide_index=True)
        st.subheader('Penjelasan SHAP'); show_explanation(translate_explanation(pd.DataFrame(s.get('explanation',[]))))
        st.caption('Contoh dipilih karena label prediksi berubah, bukan sampel representatif seluruh data pengujian.')

elif page=='Gerbang Etika':
    st.title('⚖️ Gerbang Etika Maqashid Syariah'); banner()
    checks=gate['checks']
    principles=[("Al-'Adl dan Al-Musawah",'Al-Adl dan Al-Musawah','Keadilan dan kesetaraan kemampuan deteksi antarkelompok. Landasan: QS. An-Nisa 135 dan QS. Al-Maidah 8.','Selisih TPR',result['fairness']['Equal Opportunity Difference'],'Maksimal 0,08'),('Hifz al-Mal','Hifz al-Mal','Perlindungan harta dan sumber daya pendidikan. Landasan: QS. Al-Isra 26–27.','Recall dropout',result['performance']['Recall'],'Minimal 0,70'),('La Dharar wa La Dhirar','La Dharar wa La Dhirar','Pencegahan kerugian: mitigasi tidak boleh menurunkan kemampuan deteksi kelompok secara berlebihan.','Penurunan TPR terbesar',gate['max_tpr_decline'],'Maksimal 0,05')]
    for title,key,desc,label,value,limit in principles:
        st.subheader(title); st.write(desc); a,b=st.columns(2); a.metric(label,f'{value:.4f}'); b.metric('Ambang proyek', str(limit))
        v=checks.get(key); (st.success if v is True else st.error if v is False else st.warning)('LULUS' if v is True else 'TIDAK LULUS' if v is False else 'Status tidak tersedia'); st.divider()
    st.subheader('Konsistensi inferensi'); st.write('LULUS' if result.get('deterministic') else 'TIDAK LULUS'); st.caption('Pengujian inferensi berulang, bukan reproduksibilitas pelatihan.')
    st.subheader('Peringatan keadilan')
    f=result['fairness']
    warnings=[(f['Demographic Parity Difference']>.10,'Selisih paritas demografis melebihi 0,10.'),(f['Disparate Impact']<.80,'Rasio dampak berbeda kurang dari 0,80.'),(f['FPR Difference']>.10,'Selisih FPR melebihi 0,10.')]
    for flag,msg in warnings:
        if flag: st.warning(msg)
    if not any(flag for flag,msg in warnings): st.success('Tidak ada peringatan berdasarkan tiga ambang tersebut.')
    st.subheader('Evaluasi akhir')
    translate=lambda s: {'PASS':'LULUS','FAIL':'TIDAK LULUS'}.get(s,s)
    st.dataframe(pd.DataFrame({'Evaluasi':['Model terpilih','Gerbang validasi','Gerbang pengujian','Status akhir','Mode operasional'],'Hasil':[model_names.get(selected,selected),translate(validation['status']),translate(gate['status']),status,mode]}),hide_index=True,use_container_width=True)
    st.info('Ambang numerik adalah operasionalisasi teknis penelitian, bukan ketentuan mutlak syariah atau fatwa. Keputusan bantuan tetap pada manusia. Prototipe belum layak digunakan secara operasional tanpa validasi tambahan.')

elif page == 'Riwayat Analisis':
    st.title('Riwayat Analisis')
    banner()
    rows = api('GET','/api/v1/assessments')
    if rows:
        st.dataframe(pd.DataFrame([{'Kode kasus':r['case_code'],'Skor dasar':f"{r['baseline_risk']:.2%}",'Skor mitigasi':f"{r['active_risk']:.2%}",'Keputusan':r['human_decision'].replace('_',' ').capitalize(),'Waktu (UTC)':r['created_at']} for r in rows]),hide_index=True)
    elif rows == []: st.info('Belum ada analisis.')

elif page == 'Peninjauan Keputusan Manusia':
    st.title('Peninjauan Keputusan Manusia')
    banner()
    st.info('Gunakan kasus sintetis. Jangan memasukkan identitas pribadi pada catatan. Skor AI bukan dasar tunggal keputusan.')
    rows = api('GET','/api/v1/assessments')
    if rows:
        code = st.selectbox('Pilih kode kasus',[r['case_code'] for r in rows])
        r = next(r for r in rows if r['case_code']==code)
        st.metric('Skor risiko eksperimental',f"{r['active_risk']:.2%}")
        st.write(f"Keputusan saat ini: {r['human_decision'].replace('_',' ')}")
        st.write(r.get('decision_note') or 'Belum ada catatan.')
        with st.form('decision_'+code):
            decision = st.selectbox('Keputusan manusia',['PERLU_EVALUASI_LANJUT','PERLU_PENDAMPINGAN','TIDAK_PERLU_PENDAMPINGAN'],format_func=lambda x:x.replace('_',' ').capitalize())
            note = st.text_area('Alasan keputusan',max_chars=1000)
            submit = st.form_submit_button('Simpan keputusan')
        if submit:
            if not note.strip(): st.error('Alasan wajib diisi.')
            elif api('PATCH',f'/api/v1/assessments/{code}/decision',json={'decision':decision,'note':note.strip()}) is not None:
                st.success('Keputusan tersimpan. Buka Riwayat Analisis untuk melihat perubahan.')
    elif rows == []: st.info('Buat analisis terlebih dahulu.')

elif page == 'Riwayat Audit':
    st.title('Riwayat Audit')
    rows = api('GET','/api/v1/audit/logs')
    if rows:
        names = {'ASSESSMENT_CREATED':'Analisis dibuat','HUMAN_DECISION_UPDATED':'Keputusan diperbarui','AUDIT_REVIEWED':'Audit ditinjau'}
        st.dataframe(pd.DataFrame([{'ID':r['id'],'Aktivitas':names.get(r['action'],r['action']),'Kode kasus':r.get('case_code'),'Keterangan':r['description'],'Waktu (UTC)':r['created_at']} for r in rows]),hide_index=True)
    elif rows == []: st.info('Belum ada aktivitas.')

st.divider(); st.caption('FairEdu Auditor | AI beretika untuk keadilan pendidikan | ICT dan Islam')
