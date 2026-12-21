package com.mymoneyhub.repository;

import com.mymoneyhub.entity.Transaction;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import com.mymoneyhub.entity.DataSource;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.Set;

public interface TransactionRepository extends JpaRepository<Transaction, Long> {

    List<Transaction> findByAccountIdOrderByBookingDateDesc(Long accountId);

    Optional<Transaction> findByAccountIdAndExternalId(Long accountId, String externalId);

    /** Oldest booking date written by a connector sync — the Linxo import yields to the sync from this date on. */
    @Query("select min(t.bookingDate) from Transaction t where t.account.id = :accountId and t.source = :source")
    LocalDate findFirstBookingDate(@Param("accountId") Long accountId, @Param("source") DataSource source);

    @Query("select t.externalId from Transaction t where t.account.id = :accountId and t.source = :source and t.externalId is not null")
    Set<String> findExternalIds(@Param("accountId") Long accountId, @Param("source") DataSource source);

    /**
     * Feed search, newest first. {@code accountId} null = every non-archived account; {@code pattern} is an
     * already-lowercased LIKE pattern (escaped with backslash) matched on description or category, null = no filter.
     */
    @Query(value = """
            select t from Transaction t join fetch t.account a join fetch a.institution
            where (:accountId is null and a.archived = false or a.id = :accountId)
              and (:pattern is null
                   or lower(coalesce(t.description, '')) like :pattern escape '\\'
                   or lower(coalesce(t.category, '')) like :pattern escape '\\')
            order by t.bookingDate desc, t.id desc""",
            countQuery = """
            select count(t) from Transaction t join t.account a
            where (:accountId is null and a.archived = false or a.id = :accountId)
              and (:pattern is null
                   or lower(coalesce(t.description, '')) like :pattern escape '\\'
                   or lower(coalesce(t.category, '')) like :pattern escape '\\')""")
    Page<Transaction> search(@Param("accountId") Long accountId, @Param("pattern") String pattern, Pageable pageable);
}
