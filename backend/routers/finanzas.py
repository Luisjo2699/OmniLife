from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from ..database import get_db
from ..models import TransactionModel
from ..schemas import TransactionCreate, TransactionResponse

router = APIRouter(
    prefix="/api/finanzas",
    tags=["Finanzas & Transacciones"]
)

# Constante de tasa referencial BCV Bs/USD
EXCHANGE_RATE_BCV = 36.50

# 1. Obtener resumen de Finanzas y Lista de Transacciones
@router.get("", response_model=dict)
def get_finance_dashboard(db: Session = Depends(get_db)):
    transactions = db.query(TransactionModel).all()

    usdt_balance = sum(
        t.amount if t.type == "income" else -t.amount
        for t in transactions if t.currency == "USDT"
    )
    
    bs_balance = sum(
        t.amount if t.type == "income" else -t.amount
        for t in transactions if t.currency == "Bs"
    )

    cash_usd_balance = sum(
        t.amount if t.type == "income" else -t.amount
        for t in transactions if t.currency in ["USD", "CASH"]
    )

    # Convertir todo a USD/USDT equivalente
    bs_in_usd = bs_balance / EXCHANGE_RATE_BCV
    total_net_usd = usdt_balance + cash_usd_balance + bs_in_usd

    total_monthly_expenses = sum(
        t.amount for t in transactions
        if t.type == "expense" and t.currency in ["USDT", "USD", "CASH"]
    ) + sum(
        t.amount / EXCHANGE_RATE_BCV for t in transactions
        if t.type == "expense" and t.currency == "Bs"
    )

    total_monthly_income = sum(
        t.amount for t in transactions
        if t.type == "income" and t.currency in ["USDT", "USD", "CASH"]
    ) + sum(
        t.amount / EXCHANGE_RATE_BCV for t in transactions
        if t.type == "income" and t.currency == "Bs"
    )

    return {
        "total_net_usd": round(total_net_usd, 2),
        "monthly_expenses_usd": round(total_monthly_expenses, 2),
        "monthly_income_usd": round(total_monthly_income, 2),
        "exchange_rate_bcv": EXCHANGE_RATE_BCV,
        "balances": {
            "usdt": round(usdt_balance, 2),
            "bs": round(bs_balance, 2),
            "cash_usd": round(cash_usd_balance, 2),
        },
        "recent_transactions": [TransactionResponse.from_orm(t) for t in transactions]
    }

# 2. Agregar una nueva transacción (Ingreso o Gasto en Bs, USDT, Efectivo)
@router.post("/transacciones", response_model=dict, status_code=status.HTTP_201_CREATED)
def add_transaction(transaction_in: TransactionCreate, db: Session = Depends(get_db)):
    db_tx = TransactionModel(**transaction_in.dict())
    db.add(db_tx)
    db.commit()
    db.refresh(db_tx)

    return get_finance_dashboard(db)

# 3. Eliminar una transacción
@router.delete("/transacciones/{tx_id}", response_model=dict)
def delete_transaction(tx_id: str, db: Session = Depends(get_db)):
    tx = db.query(TransactionModel).filter(TransactionModel.id == tx_id).first()
    if not tx:
        raise HTTPException(status_code=404, detail="Transacción no encontrada")

    db.delete(tx)
    db.commit()
    return get_finance_dashboard(db)
