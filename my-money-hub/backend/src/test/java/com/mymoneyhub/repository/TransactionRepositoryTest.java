package com.mymoneyhub.repository;

import com.mymoneyhub.entity.Account;
import com.mymoneyhub.entity.Institution;
import com.mymoneyhub.entity.Transaction;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.boot.test.autoconfigure.orm.jpa.TestEntityManager;
import org.springframework.data.domain.PageRequest;

import java.math.BigDecimal;
import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;

/** Runs the feed query (JPQL, LIKE escaping, archived filter, paging) against H2; schema from the entities. */
@DataJpaTest(properties = {"spring.flyway.enabled=false", "spring.jpa.hibernate.ddl-auto=create-drop"})
class TransactionRepositoryTest {

    @Autowired TestEntityManager em;
    @Autowired TransactionRepository repository;

    Account checking;
    Account archived;

    @BeforeEach
    void setUp() {
        Institution bank = em.persist(Institution.builder().name("Boursorama")
                .type(Institution.InstitutionType.BANK).connectorType(Institution.ConnectorType.ENABLE_BANKING).build());
        checking = em.persist(Account.builder().institution(bank).label("Compte courant").type(Account.AccountType.CHECKING).build());
        archived = em.persist(Account.builder().institution(bank).label("Ancien").type(Account.AccountType.CHECKING).archived(true).build());
        tx(checking, 1, "Carrefour Market", "Courses");
        tx(checking, 2, "Boulangerie 100%_bio", null);
        tx(checking, 3, "Boulangerie 100 bio", null);
        tx(checking, 4, null, "COURSES");
        tx(archived, 5, "Vieux ticket", null);
        em.flush();
        em.clear();
    }

    private void tx(Account account, int day, String description, String category) {
        em.persist(Transaction.builder().account(account).bookingDate(LocalDate.of(2026, 12, day))
                .amount(new BigDecimal("-1.00")).description(description).category(category).build());
    }

    @Test
    void allAccountsLeavesArchivedOnesOutNewestFirst() {
        var page = repository.search(null, null, PageRequest.of(0, 10));

        assertThat(page.getTotalElements()).isEqualTo(4);
        assertThat(page.getContent()).extracting(t -> t.getBookingDate().getDayOfMonth()).containsExactly(4, 3, 2, 1);
        // Account and institution are fetched with the row (no lazy loading outside the transaction).
        assertThat(page.getContent().get(0).getAccount().getInstitution().getName()).isEqualTo("Boursorama");
    }

    @Test
    void anArchivedAccountCanStillBeOpened() {
        var page = repository.search(archived.getId(), null, PageRequest.of(0, 10));

        assertThat(page.getContent()).extracting(Transaction::getDescription).containsExactly("Vieux ticket");
    }

    @Test
    void matchesDescriptionOrCategoryCaseInsensitively() {
        var page = repository.search(null, "%courses%", PageRequest.of(0, 10));

        assertThat(page.getContent()).extracting(t -> t.getBookingDate().getDayOfMonth()).containsExactly(4, 1);
    }

    @Test
    void treatsPercentAndUnderscoreLiterally() {
        var page = repository.search(null, "%100\\%\\_bio%", PageRequest.of(0, 10));

        assertThat(page.getContent()).extracting(Transaction::getDescription).containsExactly("Boulangerie 100%_bio");
    }

    @Test
    void pages() {
        var first = repository.search(checking.getId(), null, PageRequest.of(0, 3));
        var second = repository.search(checking.getId(), null, PageRequest.of(1, 3));

        assertThat(first.hasNext()).isTrue();
        assertThat(second.getContent()).hasSize(1);
        assertThat(second.hasNext()).isFalse();
    }
}
