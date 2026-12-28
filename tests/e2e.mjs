// Teste ponta a ponta no navegador. Cria dados de verdade: use um banco local ou de teste.
// APP_URL, E2E_EMAIL e E2E_SENHA vêm do ambiente. PRINTS=pasta salva capturas de tela.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const { APP_URL = 'http://localhost:5173', E2E_EMAIL, E2E_SENHA, PRINTS } = process.env
const navegador = await chromium.launch()
const pagina = await navegador.newPage({ locale: 'pt-BR', timezoneId: 'America/Sao_Paulo', viewport: { width: 1280, height: 900 } })
pagina.setDefaultTimeout(10_000)
const errosDeConsole = []
pagina.on('pageerror', (e) => errosDeConsole.push(e.message))

const ir = (nome) => pagina.getByRole('navigation').getByRole('link', { name: nome, exact: true }).click()
const botao = (nome) => pagina.getByRole('button', { name: nome, exact: true })
const print = (nome) => PRINTS && pagina.screenshot({ path: `${PRINTS}/${nome}.png`, fullPage: true })
const texto = async (alvo) => (await alvo.innerText()).replace(/\u00a0/g, ' ')
const indicador = async (nome) => {
  const cartao = pagina.locator('.cartao', { has: pagina.getByText(nome, { exact: true }) }).first()
  const valor = await texto(cartao.locator('p').nth(1))
  return Number(valor.replace(/[^\d,]/g, '').replace(',', '.'))
}
const lerDashboard = async () => ({
  mes: await indicador('Pedidos no mês'), faturado: await indicador('Faturado no mês'),
  receber: await indicador('A receber'), aguardando: await indicador('Aguardando agendamento'),
})
const ok = (nome) => console.log('ok -', nome)

try {
  const sufixo = Date.now().toString().slice(-8)
  const cliente = `Cliente E2E ${sufixo}`

  await pagina.goto(APP_URL + '/clientes')
  await pagina.getByLabel('E-mail').fill(E2E_EMAIL)
  await pagina.getByLabel('Senha').fill('senha-errada')
  await botao('Entrar').click()
  await pagina.getByText('E-mail ou senha incorretos.').waitFor()
  await print('login')
  await pagina.getByLabel('Senha').fill(E2E_SENHA)
  await botao('Entrar').click()
  await pagina.getByRole('heading', { name: 'Clientes' }).waitFor()
  ok('rota protegida e login')

  await pagina.getByLabel('Buscar cliente').fill('joao')
  await pagina.getByText('João Pereira').waitFor()
  assert.equal(await pagina.locator('main li').count(), 1)
  await pagina.getByLabel('Buscar cliente').fill('(11) 99111-0001')
  await pagina.getByRole('button', { name: /Mariana Costa/ }).click()
  await pagina.getByText('R$ 1.080,00').waitFor()
  await print('clientes')
  ok('busca por nome/telefone e pedidos do cliente')

  await ir('Produtos')
  await botao('Novo produto').click()
  await pagina.getByLabel('Nome *').fill(`Produto ${sufixo}`)
  await pagina.getByLabel('Categoria *').fill('Automação')
  await pagina.getByLabel('Preço (R$) *').fill('abc')
  await botao('Salvar produto').click()
  await pagina.getByText('Preço inválido').waitFor()
  await pagina.getByLabel('Preço (R$) *').fill('1.234,56')
  await botao('Salvar produto').click()
  await botao(`Editar preço de Produto ${sufixo}`).click()
  await pagina.getByLabel(`Preço de Produto ${sufixo}`, { exact: true }).fill('10,10')
  await botao('Salvar').click()
  await pagina.locator('li', { hasText: `Produto ${sufixo}` }).getByText('R$ 10,10').waitFor()
  await print('produtos')
  ok('cadastro de produto e edição de preço')

  await ir('Dashboard')
  const antes = await lerDashboard()
  await print('dashboard')

  await ir('Novo Pedido')
  await botao('Salvar orçamento').click()
  await pagina.getByText('Selecione o cliente.').waitFor()
  await botao('Novo cliente').click()
  await pagina.getByLabel('Nome *').fill(cliente)
  await pagina.getByLabel('Telefone (WhatsApp) *').fill('123')
  await pagina.getByLabel('Endereço da instalação *').fill('Rua Augusta, 100, Consolação, São Paulo')
  await botao('Salvar cliente').click()
  await pagina.getByText('Informe o telefone com DDD').waitFor()
  await pagina.getByLabel('Telefone (WhatsApp) *').fill('+55 (11) 98' + sufixo.slice(0, 7))
  await botao('Salvar cliente').click()
  await botao('Trocar cliente').waitFor()

  const adicionar = async (produto, qtd) => {
    const opcao = pagina.locator('option', { hasText: produto })
    await pagina.getByLabel(/^Produto/).selectOption(await opcao.getAttribute('value'))
    await pagina.getByLabel('Quantidade').fill(String(qtd))
    await botao('Adicionar').click()
  }
  const total = pagina.getByTestId('total')
  await adicionar('Câmera IP', 2)
  assert.equal(await texto(total), 'R$ 900,00')
  await adicionar('Sensor de presença', 1)
  assert.equal(await texto(total), 'R$ 1.080,00')
  await adicionar(`Produto ${sufixo}`, 3)
  assert.equal(await texto(total), 'R$ 1.110,30')
  await botao(`Remover Produto ${sufixo}`).click()
  assert.equal(await texto(total), 'R$ 1.080,00')
  await adicionar(`Produto ${sufixo}`, 3)
  await pagina.getByLabel('Forma de pagamento *').selectOption('pix')
  await pagina.getByLabel('Observações').fill('Portão eletrônico antigo, verificar compatibilidade')
  await print('novo-pedido')
  await botao('Salvar orçamento').click()
  await pagina.getByRole('heading', { name: /Pedido #\d+ Orçamento/ }).waitFor()
  assert.equal(await texto(total), 'R$ 1.110,30')
  ok('novo pedido com cliente novo e 3 produtos; total do banco = total da tela')

  assert.equal(await botao('Concluir').count(), 0)
  await botao('Aprovar').click()
  await botao('Agendar instalação').click()
  await botao('Confirmar agendamento').click() // vazio: o navegador barra
  await pagina.getByLabel('Técnico *').selectOption({ label: 'Lucas (Câmeras e sensores)' })
  await pagina.getByLabel('Data e hora *').fill('2020-01-01T10:00')
  await botao('Confirmar agendamento').click()
  await pagina.getByText('precisa ser no futuro').waitFor()
  const amanha = new Date(Date.now() + 864e5).toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' })
  await pagina.getByLabel('Data e hora *').fill(`${amanha}T16:00`)
  await print('agendar')
  await botao('Confirmar agendamento').click()
  await pagina.getByText(/Instalação: .*16:00/).waitFor()
  ok('aprovação e agendamento com técnico e data obrigatórios')

  await ir('Dashboard')
  await pagina.getByRole('row', { name: new RegExp(`16:00 .*${cliente}`) }).waitFor()
  const agendado = await lerDashboard()
  assert.equal(agendado.mes, antes.mes + 1)
  assert.equal(agendado.receber.toFixed(2), (antes.receber + 1110.3).toFixed(2))
  ok('dashboard: a receber e próximas instalações')

  await ir('Agenda')
  await botao('Lucas').click()
  const cartao = pagina.locator('li', { hasText: cliente })
  await cartao.getByRole('button', { name: 'Iniciar' }).click()
  await cartao.getByRole('button', { name: 'Concluir' }).waitFor()
  await print('agenda')
  await cartao.getByRole('button', { name: 'Concluir' }).click()
  await cartao.waitFor({ state: 'detached' })
  ok('técnico inicia e conclui pela agenda')

  await ir('Pedidos')
  await pagina.getByLabel('Filtrar por status').selectOption('concluido')
  await pagina.getByLabel('Buscar por cliente').pressSequentially(cliente)
  assert.equal(await pagina.getByLabel('Buscar por cliente').inputValue(), cliente)
  assert.equal(await pagina.locator('tbody tr').count(), 1)
  await pagina.getByRole('link', { name: /^#\d+$/ }).click()
  await pagina.getByTestId('historico').getByText('Em andamento → Concluído').waitFor()
  assert.equal(await pagina.getByTestId('historico').locator('li').count(), 5)
  await print('pedido-detalhe')
  await pagina.goBack()
  assert.equal(await pagina.getByLabel('Filtrar por status').inputValue(), 'concluido')
  await pagina.getByLabel('Buscar por cliente').fill('')
  await pagina.getByLabel('Filtrar por status').selectOption('')
  await pagina.getByRole('link', { name: '#1', exact: true }).waitFor()
  await print('pedidos')
  ok('filtros, histórico completo')

  await ir('Dashboard')
  await pagina.getByText('Faturado no mês').waitFor()
  const depois = await lerDashboard()
  assert.equal(depois.faturado.toFixed(2), (antes.faturado + 1110.3).toFixed(2))
  assert.equal(depois.receber, antes.receber)
  ok('dashboard: faturado no mês')

  await pagina.setViewportSize({ width: 390, height: 800 })
  await ir('Agenda')
  await botao('Pedro').click()
  await pagina.getByText('Fechaduras e iluminação ·').waitFor()
  await pagina.locator('main li').first().waitFor()
  const largura = await pagina.evaluate(() => document.documentElement.scrollWidth)
  assert.ok(largura <= 390, `tela de celular com rolagem horizontal: ${largura}px`)
  await print('agenda-celular')
  await botao('Sair').click()
  await botao('Entrar').waitFor()
  ok('agenda no celular e logout')

  assert.deepEqual(errosDeConsole, [])
  console.log('TUDO CERTO')
} catch (e) {
  await print('falha')
  throw e
} finally {
  await navegador.close()
}
