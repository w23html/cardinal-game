import type { DayIndex } from "../../core/types";

export interface LedgerRow {
  id: string;
  text: string;
  isError: boolean;
  errorId?: string;
}

const D1_ERRORS: LedgerRow[] = [
  {
    id: "d1-predated",
    errorId: "predated_sale",
    isError: true,
    text: "日期写在拍卖前两日。付款人是「家属卖家」。摘要却把匣子货款四十金记成已经成交。",
  },
  {
    id: "d1-fee",
    errorId: "fee_unpaid_but_outflow",
    isError: true,
    text: "手续费栏写着「未付」。同一行的出金已经发生：两金划给了账房。",
  },
  {
    id: "d1-path",
    errorId: "label_vs_escrow_path",
    isError: true,
    text: "付款人标签写「卖家代理人」。资金路径却是三印行托管户转入拍卖行。",
  },
];

const D1_DECOYS: LedgerRow[] = [
  {
    id: "d1-ok-buyer",
    isError: false,
    text: "日期是拍卖当日。付款人是现场买家。路径从买家本人账户到拍卖行，手续费栏写已付。",
  },
  {
    id: "d1-ok-freight",
    isError: false,
    text: "开槌后次日的运费一金。手续费栏写已付，出金与「已付」发生在同一天。",
  },
  {
    id: "d1-ok-seller",
    isError: false,
    text: "付款人标签写「卖家本人」。路径从卖家本人账户付出，没有经过托管户。",
  },
];

const LATER_ERRORS: LedgerRow[] = [
  {
    id: "wash-label",
    errorId: "label_not_path",
    isError: true,
    text: "付款人标签写「散户货款」。路径却从三印行托管户转入后再转出，像一笔小洗售。",
  },
  {
    id: "wash-fee",
    errorId: "fee_unpaid_again",
    isError: true,
    text: "摘要写「家属结清」。手续费栏仍是未付，出金栏里手续费却已经划走。",
  },
  {
    id: "wash-agent",
    errorId: "agent_vs_escrow",
    isError: true,
    text: "付款人标签写「代理人」。对手方账户仍是三印行托管户，标签和路径不是同一个人。",
  },
];

const LATER_DECOYS: LedgerRow[] = [
  {
    id: "wash-ok-wharf",
    isError: false,
    text: "标签写「码头仓储」。路径从仓储账户直接到航业，两边是同一个名字。",
  },
  {
    id: "wash-ok-fee",
    isError: false,
    text: "手续费栏写已付。出金日期和栏内日期是同一天，金额也相符。",
  },
  {
    id: "wash-ok-self",
    isError: false,
    text: "标签写「卖家本人」。路径从卖家本人账户付出，没有再经过托管户。",
  },
];

/** D1 uses the three isomorphic errors. Later days are the same kind of small wash, fewer or more by config. */
export function buildLedger(day: DayIndex, spots: number): LedgerRow[] {
  const errors = day === 1 ? D1_ERRORS : LATER_ERRORS;
  const decoys = day === 1 ? D1_DECOYS : LATER_DECOYS;
  const picked = errors.slice(0, spots).map((row) => ({ ...row, id: `d${day}-${row.id}` }));
  const fillers = decoys.map((row) => ({ ...row, id: `d${day}-${row.id}` }));
  return [...picked, ...fillers];
}
