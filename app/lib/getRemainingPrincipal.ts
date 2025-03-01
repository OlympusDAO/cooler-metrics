function getRemainingPrincipal(loan: any) {
  // If no repayments, return initial principal
  if (!loan.repaymentEvents || loan.repaymentEvents.length === 0) {
    return loan.principal;
  }

  // Get the most recent repayment event
  const latestRepayment = loan.repaymentEvents[loan.repaymentEvents.length - 1];
  return latestRepayment.principalPayable;
}

