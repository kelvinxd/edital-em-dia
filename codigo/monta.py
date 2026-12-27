"""Junta o código e as fontes em um único arquivo: ../edital-em-dia.html. Uso: python3 monta.py"""
import base64, pathlib
d = pathlib.Path(__file__).resolve().parent
b=lambda p: base64.b64encode(open(d/'fontes'/p,'rb').read()).decode()
r=lambda n: open(d/n,encoding='utf-8').read()
fontes=f"""@font-face{{font-family:Gabarito;font-weight:400 900;font-display:block;src:url(data:font/woff2;base64,{b('gabarito-latin-wght-normal.woff2')}) format("woff2")}}
@font-face{{font-family:"Hanken Grotesk";font-weight:100 900;font-display:block;src:url(data:font/woff2;base64,{b('hanken-grotesk-latin-wght-normal.woff2')}) format("woff2")}}
"""
js='\n'.join('// ===== '+n+' =====\n'+r(n) for n in ['motor.js','edital.js','base.js','telas.js','acoes.js'])
assert '</script' not in js.lower()
html=f"""<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>Edital em Dia</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="Plano de estudos para concurso que funciona sem internet: cole o edital e receba metas diárias até a prova.">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='6' fill='%23ffe24d'/%3E%3Ccircle cx='16' cy='16' r='8.5' fill='%23161a2c'/%3E%3C/svg%3E">
<!-- Fontes embutidas, sob a SIL Open Font License 1.1 (https://openfontlicense.org):
     Gabarito, Copyright 2023 The Gabarito Project Authors (https://github.com/naipefoundry/gabarito)
     Hanken Grotesk, Copyright 2021 The Hanken Grotesk Project Authors (https://github.com/marcologous/hanken-grotesk) -->
<style>
{fontes}{r('estilo.css')}</style>
</head>
<body>
<div id="casca"><header id="lado"></header><main id="m"><p class="sv">Abrindo seus estudos…</p></main></div>
<div id="semgravar" class="av al" role="alert" hidden style="position:fixed;inset:auto 0 0 0;z-index:55"><span><b>Este navegador não está salvando.</b> Baixe um backup agora e abra o arquivo no Chrome ou no Edge, fora da janela anônima.</span><button class="bt m p" data-a="bkp">Baixar backup</button></div>
<dialog id="dlg"></dialog><div id="aviso" role="status" hidden></div><div id="dica" hidden></div>
<script>
{js}
</script>
</body>
</html>
"""
saida = d.parent / "edital-em-dia.html"
saida.write_text(html, encoding="utf-8")
print(f"{saida.name}: {len(html) // 1024} KB")

