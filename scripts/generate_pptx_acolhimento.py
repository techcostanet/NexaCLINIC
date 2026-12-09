#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Gerador da Apresentação Oficial em PowerPoint (.pptx)
Treinamento: Mais do que Cuidar, Precisamos Acolher — Atendimento Humanizado e Equipe Alinhada na Dialize
Nex-Ai CLINIC — Módulo de Recursos Humanos & Educação Continuada
"""

import os
import pptx
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import PP_ALIGN

SLIDE_WIDTH = Inches(13.333)
SLIDE_HEIGHT = Inches(7.5)

NAVY_BG = RGBColor(15, 23, 42)         # #0F172A
LIGHT_BG = RGBColor(248, 250, 252)    # #F8FAFC
CARD_BG = RGBColor(255, 255, 255)     # #FFFFFF
BORDER_COLOR = RGBColor(226, 232, 240)# #E2E8F0
TEAL_PRIMARY = RGBColor(8, 145, 178)  # #0891B2
EMERALD = RGBColor(16, 185, 129)      # #10B981
INDIGO = RGBColor(79, 70, 229)        # #4F46E5
TEXT_DARK = RGBColor(15, 23, 42)      # #0F172A
TEXT_MUTED = RGBColor(100, 116, 139)  # #64748B
WHITE = RGBColor(255, 255, 255)

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
LOGO_PATH = os.path.join(BASE_DIR, 'public', 'logo.png')
IMG_DIR = os.path.join(BASE_DIR, 'public', 'docs', 'acolhimento')
OUT_PATH = os.path.join(BASE_DIR, 'public', 'docs', 'Treinamento_Mais_do_que_Cuidar_Acolher_Dialize.pptx')


def set_slide_bg(slide, color):
    bg = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0), Inches(0), SLIDE_WIDTH, SLIDE_HEIGHT)
    bg.fill.solid()
    bg.fill.fore_color.rgb = color
    bg.line.fill.background()
    return bg


def add_notes(slide, text):
    slide.notes_slide.notes_text_frame.text = text


def add_visual_slide(prs, blank_layout, tag, title, subtitle, img_filename, bullets, highlight, notes):
    slide = prs.slides.add_slide(blank_layout)
    set_slide_bg(slide, LIGHT_BG)

    # Top accent bar
    bar = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0), Inches(0), SLIDE_WIDTH, Inches(0.1))
    bar.fill.solid()
    bar.fill.fore_color.rgb = TEAL_PRIMARY
    bar.line.fill.background()

    # Header
    tb = slide.shapes.add_textbox(Inches(0.65), Inches(0.32), Inches(12.0), Inches(1.1))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_top = tf.margin_right = tf.margin_bottom = 0

    p0 = tf.paragraphs[0]
    p0.text = tag.upper()
    p0.font.name = 'Arial'
    p0.font.size = Pt(10)
    p0.font.bold = True
    p0.font.color.rgb = TEAL_PRIMARY

    p1 = tf.add_paragraph()
    p1.text = title
    p1.font.name = 'Arial'
    p1.font.size = Pt(22)
    p1.font.bold = True
    p1.font.color.rgb = TEXT_DARK
    p1.space_before = Pt(3)

    p2 = tf.add_paragraph()
    p2.text = subtitle
    p2.font.name = 'Arial'
    p2.font.size = Pt(11)
    p2.font.color.rgb = TEXT_MUTED
    p2.space_before = Pt(2)

    # Left: Visual Image Frame
    img_path = os.path.join(IMG_DIR, img_filename)
    img_frame = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.65), Inches(1.65), Inches(6.9), Inches(4.0))
    img_frame.fill.solid()
    img_frame.fill.fore_color.rgb = CARD_BG
    img_frame.line.color.rgb = BORDER_COLOR
    img_frame.line.width = Pt(1.2)
    if os.path.exists(img_path):
        slide.shapes.add_picture(img_path, Inches(0.75), Inches(1.75), width=Inches(6.7), height=Inches(3.8))

    # Right: Key Points Card
    card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(7.85), Inches(1.65), Inches(4.83), Inches(4.0))
    card.fill.solid()
    card.fill.fore_color.rgb = CARD_BG
    card.line.color.rgb = BORDER_COLOR
    card.line.width = Pt(1.2)

    tb_r = slide.shapes.add_textbox(Inches(8.1), Inches(1.85), Inches(4.35), Inches(3.6))
    tf_r = tb_r.text_frame
    tf_r.word_wrap = True
    tf_r.margin_left = tf_r.margin_top = tf_r.margin_right = tf_r.margin_bottom = 0

    pr0 = tf_r.paragraphs[0]
    pr0.text = "PONTOS-CHAVE"
    pr0.font.name = 'Arial'
    pr0.font.size = Pt(10)
    pr0.font.bold = True
    pr0.font.color.rgb = INDIGO
    pr0.space_after = Pt(8)

    for b_title, b_desc in bullets:
        pb = tf_r.add_paragraph()
        pb.space_before = Pt(6)
        pb.space_after = Pt(4)
        r1 = pb.add_run()
        r1.text = f"• {b_title}: "
        r1.font.name = 'Arial'
        r1.font.size = Pt(11.5)
        r1.font.bold = True
        r1.font.color.rgb = TEXT_DARK
        r2 = pb.add_run()
        r2.text = b_desc
        r2.font.name = 'Arial'
        r2.font.size = Pt(11)
        r2.font.color.rgb = TEXT_MUTED

    # Bottom Highlight Banner
    banner = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.65), Inches(5.95), Inches(12.03), Inches(0.95))
    banner.fill.solid()
    banner.fill.fore_color.rgb = NAVY_BG
    banner.line.fill.background()

    tb_b = slide.shapes.add_textbox(Inches(0.9), Inches(6.12), Inches(11.5), Inches(0.6))
    tf_b = tb_b.text_frame
    tf_b.word_wrap = True
    pb_h = tf_b.paragraphs[0]
    pb_h.text = highlight
    pb_h.alignment = PP_ALIGN.CENTER
    pb_h.font.name = 'Arial'
    pb_h.font.size = Pt(12.5)
    pb_h.font.bold = True
    pb_h.font.color.rgb = WHITE

    add_notes(slide, notes)


def build():
    prs = pptx.Presentation()
    prs.slide_width = SLIDE_WIDTH
    prs.slide_height = SLIDE_HEIGHT
    blank = prs.slide_layouts[6]

    # SLIDE 1 - CAPA
    s1 = prs.slides.add_slide(blank)
    set_slide_bg(s1, NAVY_BG)
    if os.path.exists(LOGO_PATH):
        s1.shapes.add_picture(LOGO_PATH, Inches(0.7), Inches(0.65), height=Inches(0.9))

    capa_img = os.path.join(IMG_DIR, 'slide-01-acolher.jpg')
    if os.path.exists(capa_img):
        s1.shapes.add_picture(capa_img, Inches(7.1), Inches(1.4), width=Inches(5.55), height=Inches(3.15))

    tb1 = s1.shapes.add_textbox(Inches(0.7), Inches(2.0), Inches(6.1), Inches(4.2))
    tf1 = tb1.text_frame
    tf1.word_wrap = True

    p_tag = tf1.paragraphs[0]
    p_tag.text = "CAPACITAÇÃO INSTITUCIONAL DIALIZE • EDUCAÇÃO CONTINUADA"
    p_tag.font.name = 'Arial'
    p_tag.font.size = Pt(10.5)
    p_tag.font.bold = True
    p_tag.font.color.rgb = EMERALD

    p_title = tf1.add_paragraph()
    p_title.text = "Mais do que Cuidar,\nPrecisamos Acolher"
    p_title.font.name = 'Arial'
    p_title.font.size = Pt(34)
    p_title.font.bold = True
    p_title.font.color.rgb = WHITE
    p_title.space_before = Pt(10)

    p_sub = tf1.add_paragraph()
    p_sub.text = "Atendimento humanizado, empatia, respeito mútuo e comunicação entre equipes para a excelência na Dialize."
    p_sub.font.name = 'Arial'
    p_sub.font.size = Pt(14)
    p_sub.font.color.rgb = RGBColor(203, 213, 225)
    p_sub.space_before = Pt(14)

    tb_meta = s1.shapes.add_textbox(Inches(0.7), Inches(6.45), Inches(11.9), Inches(0.45))
    pm = tb_meta.text_frame.paragraphs[0]
    pm.text = "Público-Alvo: Todos os Profissionais (Todos os Cargos e Setores)  |  Carga Horária: 2h  |  Nota Mínima Pós-Teste: 70%"
    pm.font.name = 'Arial'
    pm.font.size = Pt(10.5)
    pm.font.color.rgb = RGBColor(148, 163, 184)
    add_notes(s1, "Abertura: Apresentar a frase-tema 'Mais do que cuidar, precisamos acolher' e reforçar que o treinamento vale para 100% da equipe Dialize.")

    slides_data = [
        (
            "Slide 2 • Propósito",
            "1. O Significado de Acolher Além do Cuidar",
            "Por que a técnica excelente precisa caminhar junto com o cuidado humano",
            "slide-01-acolher.jpg",
            [
                ("Ir além da tarefa técnica", "Oferecer atenção, respeito, empatia e cuidado verdadeiro às pessoas."),
                ("Não é apenas cumprir rotina", "Cumprir horários ou atender somente pedidos formais não basta para acolher."),
                ("Foco em pessoas", "Cada interação na clínica envolve histórias, receios e expectativas humanas.")
            ],
            "\"Mais do que cuidar, precisamos acolher\": atenção, respeito, empatia e cuidado indo além das tarefas técnicas.",
            "Destacar a diferença entre execução mecânica de tarefas e acolhimento humano."
        ),
        (
            "Slide 3 • Empatia na Prática",
            "2. Acolher com Atenção e Empatia",
            "Escuta ativa e respeito às particularidades de cada pessoa",
            "slide-02-empatia.png",
            [
                ("Ouvir com atenção", "Dar espaço para o diálogo sem pressa ou respostas automáticas."),
                ("Respeitar necessidades", "Evitar atendimento frio e padronizado que ignora a individualidade."),
                ("Demonstrar compreensão", "Validar sentimentos e adaptar o cuidado ao contexto de cada pessoa.")
            ],
            "Acolher com empatia é ouvir com atenção, respeitar necessidades individuais e demonstrar compreensão.",
            "Reforçar que diálogo e respeito às particularidades não comprometem a rotina — eles qualificam o cuidado."
        ),
        (
            "Slide 4 • Visão Integral",
            "3. Olhar Além do Paciente",
            "Cuidado humanizado considera o contexto e todas as pessoas envolvidas",
            "slide-03-alem-paciente.jpg",
            [
                ("Contexto completo", "Considerar o ambiente, as necessidades e quem acompanha a jornada na clínica."),
                ("Acompanhantes e familiares", "Eles também vivenciam ansiedade, dúvidas e cansaço ao lado do paciente."),
                ("Limites éticos", "Acolher o contexto com respeito, sem invadir a vida privada nem assumir papéis indevidos.")
            ],
            "Olhar além do paciente significa considerar o contexto, as necessidades e todas as pessoas envolvidas no atendimento.",
            "Explicar que a experiência de atendimento inclui acompanhantes, ambiente e suporte intersetorial."
        ),
        (
            "Slide 5 • Cultura Dialize",
            "4. Humanização é Responsabilidade de Todos",
            "Da recepção à assistência, cada cargo e setor constrói o acolhimento",
            "slide-04-todos-dialize.jpg",
            [
                ("Sem exceções", "Não depende só da enfermagem, só da linha de frente ou só dos gestores."),
                ("Todos os cargos e setores", "Recepção, Assistência, Médicos, Higienização, Manutenção, Farmácia, Nutrição, RH e Gestão."),
                ("Impacto compartilhado", "Um sorriso na portaria ou um ambiente limpo já são formas concretas de acolher.")
            ],
            "Na Dialize, o atendimento humanizado é responsabilidade de TODOS os profissionais, independente do cargo ou setor.",
            "Enfatizar o papel de cada setor na experiência total de quem entra na Dialize."
        ),
        (
            "Slide 6 • Relações Saudáveis",
            "5. Respeito e Cordialidade no Ambiente de Trabalho",
            "Como nossas atitudes diárias fortalecem o clima e a confiança",
            "slide-05-respeito.png",
            [
                ("Educação com todos", "Tratar pacientes, acompanhantes e colegas com cordialidade e respeito."),
                ("Sem distinção de cargo", "Respeito genuíno não escolhe hierarquia nem se limita ao próprio setor."),
                ("Espírito colaborativo", "Acolher solicitações com disposição, evitando indiferença ou barreiras.")
            ],
            "Atitude respeitosa é tratar pacientes, acompanhantes e colegas com educação, respeito e cordialidade.",
            "Exemplificar boas práticas de convivência respeitosa entre setores e com usuários."
        ),
        (
            "Slide 7 • Gestão de Conflitos",
            "6. Postura Diante da Insatisfação",
            "Como agir quando um paciente ou acompanhante demonstra insatisfação",
            "slide-06-insatisfacao.png",
            [
                ("1º Ouvir com atenção", "Não interrompa nem reaja na defensiva com justificativas imediatas."),
                ("2º Manter a cordialidade", "Conserve tom de voz sereno, empatia e postura acolhedora."),
                ("3º Encaminhar corretamente", "Busque o encaminhamento adequado da situação em vez de evitar envolvimento.")
            ],
            "Diante de insatisfação: ouça com atenção, mantenha a cordialidade e busque o encaminhamento adequado.",
            "Mostrar que reclamar não é problema exclusivo da gestão; o primeiro acolhimento pertence a quem ouve."
        ),
        (
            "Slide 8 • Sinergia & Comunicação",
            "7. Comunicação, Equipe Alinhada e Apoio Mútuo",
            "A cooperação intersetorial evita falhas e eleva a segurança",
            "slide-07-equipe-alinhada.png",
            [
                ("Comunicação constante", "Facilita a cooperação, evita falhas e torna o atendimento seguro e organizado."),
                ("Equipe alinhada", "Cada profissional compreende seu papel, compartilha informações e colabora."),
                ("Apoio ao colega", "Percebeu dificuldade em outro setor? Ofereça apoio dentro de suas possibilidades.")
            ],
            "Equipe alinhada compreende papéis, compartilha informações, coopera e apoia colegas proativamente.",
            "Conectar comunicação entre profissionais, alinhamento de equipe e ajuda proativa entre setores."
        ),
        (
            "Slide 9 • Excelência",
            "8. O Que Constrói um Atendimento de Excelência",
            "Síntese do compromisso Dialize com o cuidado humanizado",
            "slide-08-excelencia.png",
            [
                ("Estrutura não basta", "Equipamentos modernos e rapidez sem acolhimento não geram excelência."),
                ("Trabalho integrado", "Não é atuação individual isolada, e sim união entre setores."),
                ("Fórmula Dialize", "Equipe alinhada + comunicação clara + cooperação + papel no acolhimento.")
            ],
            "Excelência = Equipe alinhada que se comunica, coopera e entende seu papel no acolhimento.",
            "Encerrar reforçando o pós-teste (nota mínima 70%) e a emissão do certificado digital em PDF."
        )
    ]

    for item in slides_data:
        add_visual_slide(prs, blank, *item)

    prs.save(OUT_PATH)
    print(f"PPTX gerado com sucesso: {OUT_PATH}")


if __name__ == '__main__':
    build()
